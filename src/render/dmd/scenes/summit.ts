import type { CableState } from "../../../game/summit";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, DMD_COLS, DMD_ROWS, MAX, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor, widthOf,
  type Dots, type TextStyle,
} from "../Dots";
import { award, prize, steelBall } from "../shared";
import rules from "../../../../design/tables/summit/rules.json";

/**
 * Summit on the display: the last cable car, the weather it climbs into and
 * the station at the top. Sprites are in design/dmd-scenes/summit.svg.
 */

const TAU = Math.PI * 2;

// ─────────────── light and weather ───────────────

/** Scale one column of the picture. */
function column(d: Dots, x: number, by: number): void {
  const { grid } = d;
  if (by < 1) for (let i = x; i < grid.length; i += DMD_COLS) grid[i] = Math.floor(grid[i] * by + 0.5);
}

/** Scale the picture down to `k` of its light between two columns: none of it
 * at `from`, all of it at `to` (either way round). */
function dusk(d: Dots, from: number, to: number, k: number): void {
  for (let x = 0; x < DMD_COLS; x++) column(d, x, lerp(1, k, clamp01((x - from) / (to - from))));
}

/** Dark enough to read `room` dots of words in the middle of the panel, with
 * the picture still at full light to either side of them. */
function pit(d: Dots, room: number, k: number): void {
  for (let x = 0; x < DMD_COLS; x++) column(d, x, lerp(k, 1, clamp01((Math.abs(x - 63.5) - room / 2) / 15)));
}

const WAVES = Float32Array.from({ length: 1024 }, (_, i) => Math.sin((i / 1024) * TAU));
/** A sine looked up, for pictures that want thousands of them. */
const wave = (a: number): number => WAVES[(a * (1024 / TAU)) & 1023];

/** Snow on the wind: three depths, the nearest flakes two dots wide. */
function snow(d: Dots, t: number, seed: number, n: number, vx: number, vy: number, level = 11): void {
  for (let i = 0; i < n; i++) {
    const depth = 1 + (i % 3);
    const x = rnd(seed + i * 2) * 136 + (vx * t * depth) / 3 + Math.sin(t * 2 + i) * depth;
    const y = rnd(seed + i * 2 + 1) * 36 + (vy * t * depth) / 3;
    const px = x - Math.floor(x / 136) * 136 - 4;
    const py = y - Math.floor(y / 36) * 36 - 2;
    if (depth === 3) d.rect(px, py, 2, 2, level, MAX);
    else d.plot(px, py, (level * (depth + 1)) / 4, MAX);
  }
}

/** One curtain's light before it reaches the panel, filled for each picture. */
const LIGHT = new Float32Array(DMD_COLS * DMD_ROWS);

/**
 * The aurora: `n` curtains hanging from above, their hems near row `hem`.
 * Each is a ribbon walked along its length, so where it doubles back on itself
 * the light piles up, and the fold runs along it as it ripples.
 */
function aurora(d: Dots, t: number, level: number, hem: number, n = 3, reach = 20): void {
  if (level <= 0) return;
  LIGHT.fill(0);
  for (let c = 0; c < n; c++) {
    const way = c % 2 ? -1 : 1;
    const own = c * 2.1;
    const gain = level * (c ? 0.5 : 0.72);
    for (let i = 0; i < 230; i++) {
      const s = i * 0.8 - 28;
      const a = s * 0.036 + own * 1.7;
      const x = Math.floor(s + 15 * wave(a + t * 0.9 * way) + 7 * wave(a * 2.7 - t * 1.7 * way + own) + 0.5);
      if (x < 0 || x >= DMD_COLS) continue;
      const foot = hem - c * 5 + 4.5 * wave(s * 0.03 + t * 0.7 + own) + 2.5 * wave(s * 0.085 - t * 1.6 * way);
      const ray = 0.35 + 0.65 * (0.5 + 0.5 * wave(s * 0.8 + own * 9 + 4 * wave(s * 0.06 + t * 1.3 * way)));
      const tall = reach * (0.75 + 0.35 * wave(s * 0.07 + t * 1.1 + own * 3));
      const y1 = Math.min(DMD_ROWS - 1, Math.floor(foot));
      const bright = gain * ray;
      // fading upwards from a hem that is brighter still
      let y = Math.max(0, Math.ceil(foot - tall));
      let k = 1 - (foot - y) / tall;
      for (let at = y * DMD_COLS + x; y <= y1; y++, at += DMD_COLS, k += 1 / tall) LIGHT[at] += bright * k * k;
      for (y = Math.max(0, Math.ceil(foot - 1.6)); y <= y1; y++) LIGHT[y * DMD_COLS + x] += bright * 0.5;
    }
  }
  for (let y = 0, i = 0; y < DMD_ROWS; y++)
    for (let x = 0; x < DMD_COLS; x++, i++) if (LIGHT[i] > 0.5) d.plot(x, y, Math.min(level, LIGHT[i]), MAX);
}

/** Powder snow rolling from the top left to the bottom right, `size` times the
 * sprite, each billow turning over as it comes. */
function billows(d: Dots, art: Shot["art"], t: number, n: number, size: number, speed: number, cover = 1): void {
  const puff = art("billow");
  for (let i = 0; i < n; i++) {
    const lap = (t * speed) / 190 + i / n;
    const k = lap - Math.floor(lap);
    const along = k * 190 - 30;
    const across = (rnd(i * 7 + Math.floor(lap) * 31) - 0.5) * 34;
    if (rnd(i + 300) > cover) continue;
    d.stamp(puff, along - across * 0.3, 18 + across * 0.9 + (k - 0.5) * 14, size * (0.8 + 0.4 * rnd(i + 90)), 0, t * 7 + i * 1.7);
  }
}

/** A snow crystal, `r` dots from heart to tip. */
function flake(d: Dots, cx: number, cy: number, r: number, turn: number, level: number): void {
  if (r < 1 || level <= 0) return;
  const bold = r > 9 ? 2 : 1;
  for (let i = 0; i < 6; i++) {
    const a = turn + (i * TAU) / 6;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    for (let b = 0; b < bold; b++) d.line(cx + b * Math.abs(sin), cy + b * Math.abs(cos), cx + cos * r + b * Math.abs(sin), cy + sin * r + b * Math.abs(cos), level, level * 0.8);
    for (let k = 0; k < 2; k++) {
      const at = r * (k ? 0.72 : 0.42);
      const arm = r * (k ? 0.24 : 0.36);
      for (let side = -1; side <= 1; side += 2)
        d.line(cx + cos * at, cy + sin * at, cx + cos * at + Math.cos(a + side) * arm, cy + sin * at + Math.sin(a + side) * arm, level * 0.9, level * 0.6);
    }
  }
}

// ─────────────── the mountain and its railway ───────────────

/** The peak with the station on top. Its tip is at (x + 45, y + 5). */
function mountain(d: Dots, art: Shot["art"], x: number, y: number): void {
  d.sprite(art("peak"), x, y);
  const post = art("post");
  d.carve(post, x + 39, y - 5);
  d.sprite(post, x + 39, y - 5);
}

/** The steel rope: a bright strand over a dark one. */
function rope(d: Dots, x0: number, y0: number, x1: number, y1: number, level = 12): void {
  d.line(x0, y0 + 1, x1, y1 + 1, level * 0.4, level * 0.4);
  d.line(x0, y0, x1, y1, level, level);
}

/** The last car in close-up, hung from its grip at (x, y) and swung `deg`
 * degrees: positive throws its floor to the right. */
function lastCar(d: Dots, art: Shot["art"], x: number, y: number, deg: number, gain = 0): void {
  const car = art("car");
  const frame = Math.max(0, Math.min(8, Math.round(4 + deg / 4)));
  // what the nine frames cannot show is made up by a nudge sideways
  const px = x - 30 + (deg - (frame - 4) * 4) * 0.35;
  d.carve(car, px, y - 1, frame);
  d.sprite(car, px, y - 1, frame, 0, gain);
  d.rect(x - 4, y - 1, 9, 2, 14 + gain);
  d.rect(x - 3, y + 1, 2, 1, 6);
  d.rect(x + 2, y + 1, 2, 1, 6);
}

/** The car in the middle distance. */
function carlet(d: Dots, art: Shot["art"], x: number, y: number, deg: number): void {
  const car = art("car-mid");
  const frame = Math.max(0, Math.min(4, Math.round(2 + deg / 7)));
  d.carve(car, x - 14, y - 1, frame);
  d.sprite(car, x - 14, y - 1, frame);
  d.rect(x - 1, y - 1, 3, 2, 14);
}

/** The rope in close-up, three strands laid round each other: `strands` of them
 * are still there. `hum` is how far it shakes, `slip` runs it through the hand
 * that holds it at the left. */
function hawser(d: Dots, t: number, y: number, strands: number, hum: number, slip: number): void {
  const beat = hum * Math.sin(t * 57);
  for (let x = 0; x < DMD_COLS; x++) {
    const cy = y + beat * wave(x * 0.1 + 2.2) * Math.min(1, Math.abs(x - 21) / 24);
    d.rect(x, cy - 5, 1, 11, 0);
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < strands; i++) {
        const a = x * 0.34 + (i * TAU) / 3 - slip;
        const near = wave(a + TAU / 4);
        if (near >= 0 !== (pass === 1)) continue;
        const at = cy + 3 * wave(a);
        const lit = 0.62 + 0.38 * near;
        d.plot(x, at - 1, 15 * lit);
        d.plot(x, at, 12 * lit);
        d.plot(x, at + 1, 5 * lit);
      }
  }
}

/** A lattice pylon whose head, with its wheels, is at (x, y). */
function pylon(d: Dots, x: number, y: number, level: number): void {
  for (let k = 0; k < 2; k++) {
    d.line(x - 1 - k, y, x - 9 - k, y + 40, level);
    d.line(x + 1 + k, y, x + 9 + k, y + 40, level * 0.6);
  }
  for (let i = 0; i < 5; i++) {
    const a = 1 + i * 1.5;
    d.line(x - a, y + i * 8, x + a + 1.5, y + i * 8 + 8, level * 0.7);
    d.line(x + a, y + i * 8, x - a - 1.5, y + i * 8 + 8, level * 0.5);
  }
  d.rect(x - 9, y - 1, 19, 2, level);
  for (let i = -1; i <= 1; i++) d.disc(x + i * 7, y, 2, 15 * (level / 12));
}

// ─────────────── the instruments ───────────────

/** A brass dial. The needle runs from 0 (bottom left) over the top to 1. */
function dial(d: Dots, cx: number, cy: number, r: number, needle: number): void {
  const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + r));
  const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + r));
  const rim = r > 18 ? 4 : 3;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > r + 0.4) continue;
      if (q > r - rim) {
        // the bezel is rounded: its inner slope catches the light the other way
        const lit = (-dx * 0.6 - dy * 0.8) / (q || 1);
        d.plot(x, y, 8 + 6.5 * lit * (q > r - rim / 2 ? 1 : -0.7));
      } else d.plot(x, y, 2.4 - (dx + dy) / r);
    }
  for (let i = 0; i < 12; i++) {
    // the last of the scale is a solid band: weather to stay in for
    const a = (1.95 + i * 0.0275) * Math.PI;
    for (let k = 1; k < 4; k++) d.plot(cx + Math.cos(a) * (r - rim - k), cy + Math.sin(a) * (r - rim - k), 9);
  }
  for (let i = 0; i <= 10; i++) {
    const a = (0.75 + i * 0.15) * Math.PI;
    const long = i % 5 ? 2 : 4;
    d.line(cx + Math.cos(a) * (r - rim - 1), cy + Math.sin(a) * (r - rim - 1), cx + Math.cos(a) * (r - rim - 1 - long), cy + Math.sin(a) * (r - rim - 1 - long), i > 7 ? 15 : 10);
  }
  const a = (0.75 + needle * 1.5) * Math.PI;
  const tip = r - rim - 2;
  const nx = cx + Math.cos(a) * tip;
  const ny = cy + Math.sin(a) * tip;
  const bx = cx - Math.cos(a) * r * 0.2;
  const by = cy - Math.sin(a) * r * 0.2;
  d.limb(bx, by, r * 0.2, nx, ny, 1.8, 0);
  d.limb(bx, by, r * 0.14, nx, ny, 0.7, 15);
  d.disc(cx, cy, r * 0.14, 9);
  d.plot(cx - 1, cy - 1, 15);
}

/** One cup: a half shell of radius `r` whose mouth faces (`fx`, `fz`), where z
 * is towards the viewer. */
function cup(d: Dots, cx: number, cy: number, r: number, fx: number, fz: number, level: number): void {
  const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + r));
  const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + r));
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2);
      const near = nx * fx + nz * fz;
      // the outside of the shell, else a look into it, else nothing there
      if (near <= 0) d.plot(x, y, near > -0.16 ? level : level * (0.25 + 0.85 * clamp01(-0.45 * nx - 0.6 * ny + 0.62 * nz)));
      else if (nx * fx - nz * fz <= 0) d.plot(x, y, level * (0.06 + 0.3 * clamp01(0.5 * nx + 0.6 * ny + 0.2 * nz)));
    }
}

/** The wind cups on their mast, turned to `a`, seen from a little above. */
function cups(d: Dots, cx: number, cy: number, reach: number, a: number, r: number): void {
  d.limb(cx, cy + 2, 2.6, cx, 40, 3.4, 0);
  for (let y = Math.round(cy); y < DMD_ROWS; y++) for (let x = -2; x <= 2; x++) d.plot(cx + x, y, 12 - (x + 2) * 2.4);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 3; i++) {
      const b = a + (i * TAU) / 3;
      const near = Math.sin(b);
      if (near >= 0 !== (pass === 1)) continue;
      const x = cx + Math.cos(b) * reach;
      const y = cy + near * reach * 0.24;
      const size = r * (1 + 0.22 * near);
      d.limb(cx, cy, 1.4, x, y, 1.4, 0);
      d.line(cx, cy, x, y, 14, 9 + 3 * near);
      d.disc(x, y, size + 1, 0);
      cup(d, x, y, size, near, -Math.cos(b), 12 + 3 * near);
    }
    if (!pass) {
      d.disc(cx, cy, 3.5, 0);
      d.sphere(cx, cy, 3, 15, -0.5, -0.6, 0.6);
    }
  }
}

// ─────────────── the video mode ───────────────

/** How long the instructions stay up: the first gust is at 1.6 s. */
const BRIEF_S = 1.05;
/** How far the wind can throw the car, degrees. */
const BLOWN = 16;
const LINES: readonly TextStyle[] = [STYLE.small, STYLE.tiny];

/** How far out the car is, `u` (0 to 1) of the way through a gust. */
const blown = (u: number): number => 3 + (BLOWN - 3) * ease.out(clamp01(u * 1.5));

/** The player's bat on one side (-1 left, 1 right), `up` from 0 to 1. */
function bat(d: Dots, side: number, up: number, level: number): void {
  const x0 = 64 + side * 60;
  const x1 = 64 + side * 38;
  const tip = lerp(30, 17, up);
  d.limb(x0, 25, 5.4, x1, tip, 3.2, 0);
  d.limb(x0, 25, 4, x1, tip, 1.9, level);
  d.limb(x0, 24, 1.4, x1 + side * 2, tip - 1, 0.5, Math.min(15, level + 4));
  d.disc(x0, 25, 1.5, 2);
}

/** Arrowheads flying in from one side: where the wind is coming from. */
function gusts(d: Dots, side: number, t: number, level: number): void {
  for (let i = 0; i < 3; i++) {
    const k = (t * 2.4 + i / 3) % 1;
    const x = 64 + side * lerp(66, 30, k);
    const v = level * Math.min(1, (1 - k) * 3);
    for (let a = -7; a <= 7; a++) for (let w = 0; w < 3; w++) d.plot(x + side * (Math.abs(a) - w), 16 + a, v - w * 2, MAX);
  }
}

let whole = "";
let head = "";
let tail = "";
/** Cut a line in two (`head` and `tail`) at the space nearest its middle, once. */
function split(line: string): void {
  if (line === whole) return;
  whole = line;
  const mid = line.length / 2;
  const before = line.lastIndexOf(" ", mid);
  const after = line.indexOf(" ", mid);
  const gap = before < 0 || (after > 0 && after - mid < mid - before) ? after : before;
  head = gap < 0 ? line : line.slice(0, gap);
  tail = gap < 0 ? "" : line.slice(gap + 1);
}

let paid = 0;
let paidText = "";
/** What a held gust paid, written out once. */
function pay(points: number): string {
  if (points !== paid) paidText = fmtScore((paid = points));
  return paidText;
}

/** HOLD THE CABLE. The bat is called for exactly while the rules would take
 * the answer: `gust` is theirs, not worked out here. */
const cableGame: SceneDef = {
  durS: 10,
  enter: "iris",
  fps: 60, // the player is steering by it
  draw(d, s) {
    const g = s.live as CableState | undefined;
    if (!g) return;
    const { t } = g;
    const { art } = s;
    const last = g.next - 1;
    const since = last < 0 ? 99 : t - g.judgedAt;
    const open = g.next < g.dirs.length;
    const at = g.first + g.next * g.every;
    // the way the next gust will throw the car, and the last one did
    const push = open ? (g.dirs[g.next] === "left" ? 1 : -1) : 0;
    const was = last < 0 ? 0 : g.dirs[last] === "left" ? 1 : -1;
    const building = open ? ramp(t, at - 0.75, at) : 0;
    const now = g.gust !== null;
    const u = now ? (t - at) / g.window : 0;

    // ── the car ──
    let deg = 2.5 * Math.sin(t * 1.9) * (1 - building) + push * building * 2;
    if (now) deg = push * blown(u) + Math.sin(t * 43) * 0.9;
    else if (since < 2.5) {
      const from = was * blown((g.judgedAt - g.first - last * g.every) / g.window);
      const held = g.results[last];
      const k = held ? since : Math.max(0, since - 0.3);
      deg = lerp(from * Math.cos(k * 5.5) * Math.exp(-k * (held ? 1.9 : 1.2)), deg, ramp(k, 0.7, 1.6));
    }

    // ── the weather ──
    const storm = now ? 1 : building * 0.6 + (since < 0.5 ? 0.5 - since : 0);
    d.sprite(art("valley"), -((t * 9) % 128), 21 + deg * 0.1);
    d.sprite(art("valley"), 128 - ((t * 9) % 128), 21 + deg * 0.1);
    d.fade(0.5);
    snow(d, t, 11, 26, storm > 0.1 ? push * 40 : 12, 16, 8);
    const blow = now || building > 0 ? push : was;
    if (storm > 0.02) d.streaks(t, 21, Math.round(8 + 46 * storm), blow > 0 ? 0.1 : Math.PI - 0.1, 300, 34, 4 + 8 * storm);
    if (now) gusts(d, -push, t, 12);
    else if (building > 0.2) gusts(d, -push, t, 7 * building);
    rope(d, 0, 7, 64, 1 - Math.abs(deg) * 0.04);
    rope(d, 64, 1, 128, -5);
    lastCar(d, art, 64, 1, deg);

    // ── the bats ──
    for (let side = -1; side <= 1; side += 2) {
      const called = now && side === push;
      const swung = last >= 0 && g.results[last] && side === was ? Math.min(ramp(since, -0.01, 0.04), 1 - ramp(since, 0.2, 0.4)) : 0;
      bat(d, side, swung, called ? (Math.floor(t * 12) % 2 ? 15 : 10) : swung > 0 ? 15 : 5);
    }
    if (now) {
      // which one, and how long there is to do it
      const cx = 64 + push * 46;
      const lamp = Math.floor(t * 12) % 2 ? STYLE.bold : HOT_LINE;
      d.printC("FLIP", cx, 0, lamp);
      d.printC(push > 0 ? "RIGHT" : "LEFT", cx, 10, STYLE.small);
      const left = 36 * (1 - u);
      d.rect(push > 0 ? 92 : 0, 30, 36, 2, 2);
      d.rect(push > 0 ? 128 - left : 0, 30, left, 2, 15);
      d.flash(9 * (1 - ramp(t - at, 0, 0.1)));
      d.shake(t - at, 3, 0.2);
    }

    // ── what became of the last one ──
    if (since < 1.1) {
      const cx = 64 + was * 46;
      if (g.results[last]) {
        d.glow(64 + was * 30, 18, 40, 13 * (1 - ramp(since, 0, 0.2)));
        d.sparks(64 + was * 30, 20, since, 70 + last * 50, 22, 100, 60, 0.7);
        d.slam("HELD", cx, 0, STYLE.bold, since);
        let hits = 0;
        for (let i = 0; i <= last; i++) if (g.results[i]) hits++;
        if (since > 0.18) d.printC(pay(g.points / hits), cx, 10, LINES[g.points / hits > 99999 ? 1 : 0]);
      } else {
        // the grip slips and the roof sheds its snow
        d.sparks(64 + was * 8, 10, since, 90 + last * 50, 20, 60, 150, 0.8, 12);
        d.slam("MISS", cx, 0, STYLE.bold, since);
      }
      d.shake(since, g.results[last] ? 2 : 3, 0.2);
    }

    // ── the three so far ──
    for (let i = 0; i < g.results.length; i++) {
      const x = 73 + i * 7;
      d.rect(x - 1, 0, 7, 5, 0);
      if (g.results[i] === null) d.box(x, 0, 5, 4, i === g.next && now ? 15 : 7);
      else if (g.results[i]) d.rect(x, 0, 5, 4, 15);
      else {
        d.line(x, 0, x + 4, 3, 7);
        d.line(x + 4, 0, x, 3, 7);
      }
    }

    // ── what it is and what to do, gone before the first gust ──
    const brief = ease.in(ramp(t, BRIEF_S, BRIEF_S + 0.3));
    if (brief < 1) {
      // a card that is pulled up off the panel: a small car is blown out and
      // batted back, twice, beside the words
      const y = Math.round(-36 * brief);
      const k = Math.max(0, (t - 0.16) / 0.44) % 1;
      const out = k < 0.55 ? ease.out(k / 0.55) : 1 - ease.out((k - 0.55) / 0.45) * 1.2;
      const hit = k < 0.5 ? 0 : 1 - ramp(k, 0.62, 0.95);
      d.rect(0, 0, 128, 32 + y, 0);
      for (let i = 0; i < 2; i++) for (let a = -4; a <= 4; a++) d.rect(2 + i * 5 + k * 5 - Math.abs(a), 22 + a + y, 2, 1, 13 * (1 - k));
      rope(d, 0, 13 + y, 42, 12 + y, 10);
      carlet(d, art, 25, 12 + y, 15 * out);
      d.limb(52, 30 + y, 3, 40, lerp(31, 22, hit) + y, 1.6, hit > 0 ? 15 : 7);
      d.printC(s.caption, 64, 1 + y, lineFor(s.caption));
      split(s.sub);
      d.printC(head, 90, 12 + y, lineFor(head, 74));
      d.printC(tail, 90, 22 + y, lineFor(tail, 74));
    }
    if (!open && since > 1) {
      d.rect(0, 23, 128, 9, 4, SUB);
      d.enter("THE WIND DROPS", 64, 24, STYLE.small, since - 1, "type", 0.03);
    }
  },
};
const HOT_LINE: TextStyle = { ...STYLE.bold, shade: 15 };

// ─────────────── the title ───────────────

/** The name as the cabinet has it: a cap of snow on letters of fire. */
const SNOWED: TextStyle = { ...STYLE.title, shade: [15, 15, 15, 15, 7, 9, 10, 11, 12, 13, 13, 12, 10] };
const NAME = ["S", "U", "M", "M", "I", "T"];
const NAME_SCALE = 1.55;
/** Where each letter's middle falls, in dots from the left of the word. */
const NAME_AT = NAME.map((c, i) => widthOf(NAME.slice(0, i).join("") + (i ? " " : ""), STYLE.title) - (i ? 3 : 0) + widthOf(c, STYLE.title) / 2);
const NAME_W = widthOf(NAME.join(""), STYLE.title);

/** Dark lettering for a lit window. */
const WINDOW: TextStyle = { font: STYLE.title.font, shade: 0 };

/** Height of the crags' skyline, dot by dot: the sprite's own outline. */
const SKYLINE = [0, 9, 9, 4, 16, 8, 24, 2, 33, 9, 41, 6, 52, 11, 60, 5, 70, 1, 79, 8, 88, 6, 97, 11, 106, 4, 114, 7, 121, 11, 128, 9];
const CREST = Float32Array.from({ length: 128 }, (_, x) => {
  let i = 0;
  while (SKYLINE[i + 2] <= x) i += 2;
  return lerp(SKYLINE[i + 1], SKYLINE[i + 3], (x - SKYLINE[i]) / (SKYLINE[i + 2] - SKYLINE[i]));
});
/** The skyline under column x, smoothed to the width of a ball. */
function crest(x: number): number {
  let sum = 0;
  for (let i = -4; i <= 4; i++) sum += CREST[((Math.round(x + i) % 128) + 128) % 128];
  return sum / 9;
}

/** The tunnel worked out once, rather larger than the panel so that it can
 * swing: how near each dot of the walls is (1 is beside us), which part of
 * them it is (0 rock, 1 floor, 2 rail), its light, and a roughness. */
const CAVE_W = 176;
const CAVE_H = 40;
const CAVE_X = 88;
const CAVE_Y = 18;
const CAVE = new Float32Array(CAVE_W * CAVE_H);
const CAVE_LIT = new Float32Array(CAVE_W * CAVE_H);
const CAVE_PART = new Uint8Array(CAVE_W * CAVE_H);
const CAVE_BUMP = new Uint8Array(CAVE_W * CAVE_H);
for (let y = 0, i = 0; y < CAVE_H; y++)
  for (let x = 0; x < CAVE_W; x++, i++) {
    const dx = (x - CAVE_X) / 52;
    const dy = (y - CAVE_Y) / 20;
    const wall = dy < 0 ? Math.sqrt(dx * dx + dy * dy) : Math.abs(dx);
    const q = Math.max(0.01, wall, dy);
    const floor = dy > wall;
    CAVE[i] = q;
    CAVE_PART[i] = !floor ? 0 : Math.abs(Math.abs(dx) / q - 0.42) < 0.06 ? 2 : 1;
    CAVE_LIT[i] = floor ? 1 : dx < 0 ? 1 : 0.68;
    CAVE_BUMP[i] = Math.floor((Math.atan2(dy, dx) / TAU + 0.5) * 46);
  }

/** The lit-up letters of P-E-A-K, one to a window of the station. */
const PEAK = ["P", "E", "A", "K"];

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: the aurora wakes, the peak rises, and the last car goes by so
   * close that the name is left behind it. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 3, 30, -1, 0, 8);
      aurora(d, t * 1.2, 3 + 7 * ramp(t, 0, 0.9) - 5 * ramp(t, 1.3, 1.8), 19, 3, 22);
      const rise = ease.out(ramp(t, 0, 1));
      const named = ramp(t, 1.2, 1.7);
      mountain(d, art, lerp(22, 57, ease.inOut(named)), lerp(30, 7, rise));
      const far = t - 2;
      if (far > 0) {
        rope(d, 0, 27, 102, 9, 11);
        const x = lerp(-14, 95, ease.inOut(ramp(far, 0, 1.9)));
        carlet(d, art, x, 27 - (x * 18) / 102, 6 * Math.sin(t * 4));
      }
      d.sprite(art("valley"), -t * 3, lerp(33, 22, rise));
      if (named > 0) dusk(d, 99, 88, 1 - 0.55 * named);
      // the car: dead close, filling the panel, left to right
      const pass = ramp(t, 0.95, 1.95);
      const cx = lerp(-34, 166, pass);
      for (let i = 0; i < NAME.length; i++) {
        const lx = 50 + (NAME_AT[i] - NAME_W / 2) * NAME_SCALE;
        const age = ((cx - lx - 6) / 200) * 1;
        if (age > 0) d.printZoom(NAME[i], lx, 11.5 - 3 * Math.sin(Math.min(1, age * 7) * Math.PI), SNOWED, NAME_SCALE, age < 0.09 ? 15 : -1);
      }
      if (pass > 0 && pass < 1) {
        rope(d, 0, 4, 128, -3);
        lastCar(d, art, cx, 4 - cx * 0.05, 7 * Math.sin(t * 5));
        d.streaks(t, 71, 10, Math.PI, 260, 24, 8);
      }
      d.enter("PINBALL REVERIE", 50, 25, STYLE.tiny, t - 2, "type", 0.025);
      snow(d, t, 5, 26, -14, 12, 11);
      if (t > 2.1) {
        // powder shaken off the letters
        d.sparks(20, 4, t - 2.1, 40, 8, 20, 50, 0.9, 11);
        d.sparks(84, 4, t - 3, 60, 10, 20, 50, 0.9, 11);
      }
    },
  },

  /** The ridge, at a run: the ball ploughs the crest and the wind tears. */
  ridge: {
    durS: 1.4,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const step = s.caption.includes("×") ? (s.caption.endsWith("4") ? 2 : 1) : 0;
      const speed = 130 + step * 45;
      const at = t * speed;
      d.stars(t, 21, 18, -30, 0, 7);
      // ribbons of wind over the crest, as they are painted in the lane
      for (let i = 0; i < 3 + step; i++)
        for (let x = 0; x < 128; x++) {
          const k = Math.sin(x * 0.045 + t * (7 + i) + i * 2.1);
          const v = (4 + step) * (0.4 + 0.6 * Math.sin(x * 0.07 + t * 13 + i * 1.3));
          d.plot(x, 6 + i * 2.5 + 4 * k, v + 2, MAX);
        }
      const roll = at % 128;
      d.sprite(art("crags"), -roll, 15);
      d.sprite(art("crags"), 128 - roll, 15);
      const bx = 25;
      const by = 15 + crest(bx + at) - 5;
      // powder thrown up behind, more of it for every step of the combo
      for (let i = 0; i < 46 + step * 22; i++) {
        const turn = t * (2 + rnd(i + 70)) + rnd(i);
        const lap = Math.floor(turn) * 13;
        const k = turn - Math.floor(turn);
        const x = bx - 1 - k * (16 + 34 * rnd(i * 3 + lap));
        const y = by + 5 - k * (1 - k * 0.75) * (10 + 62 * rnd(i * 5 + lap + 1) ** 2);
        d.disc(x, y, 2.2 * (1 - k) * rnd(i + 30) + 0.4, 15 * (1 - k * 0.8), MAX);
      }
      d.disc(bx, by, 6.2, 0);
      steelBall(d, bx, by, 5.5);
      if (step) d.glow(bx, by, 15 + step * 5, 4 + 3 * step);
      dusk(d, 36, 54, 1 - 0.62 * ramp(t, 0.05, 0.2));
      award(d, s, t - 0.1, 86, 82);
    },
  },

  /** P-E-A-K: a lamp is lit behind each window of the station, then the view
   * draws back until the station is a light on the mountain, and the free car
   * sets off for it. */
  peak: {
    durS: 2.1,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const back = ease.inOut(ramp(t, 0.66, 0.98));
      const size = 9 ** (1 - back);
      const u = t - 0.98;
      // the mountain makes room as the caption goes up to the top row
      const down = 10 * ease.inOut(ramp(u, 0.32, 0.5));
      const sx = lerp(64, 111, back);
      const sy = lerp(16, 9, back) + down;
      d.stars(t, 3, 24, -4, 0, 9);
      if (back > 0) d.stamp(art("peak"), sx - 2.5 * size, sy + 13.5 * size, size);
      if (back < 1) {
        const wall = size / 9;
        d.stamp(art("front"), sx, sy, wall);
        for (let i = 0; i < 4; i++) {
          const x = sx + (17.5 + i * 31 - 64) * wall;
          const y = sy + 3 * wall;
          const lit = t - 0.14 - i * 0.11;
          if (lit > 0) {
            d.gradient(x - 10.5 * wall, y - 8 * wall, 21 * wall, 16 * wall, 15, 11);
            d.rect(x - 14 * wall, y + 10 * wall, 28 * wall, 3 * wall, 15);
            d.glow(x, y, 26, 14 * (1 - ramp(lit, 0, 0.2)) + 3);
          }
          d.printZoom(PEAK[i], x, y, WINDOW, 1.2 * wall, lit > 0 ? 0 : 3);
        }
        d.shake(t - 0.66, 2, 0.2);
      } else {
        d.carve(art("post"), 105, 2 + down);
        d.sprite(art("post"), 105, 2 + down);
        d.glow(111, 7 + down, 20, 7 + 2 * Math.sin(t * 9));
      }
      if (u <= 0) return;
      rope(d, 0, 14, 111, 7 + down, 11);
      const x = lerp(-14, 23, ease.out(ramp(u, 0, 1.3)));
      pit(d, 58, 0.25);
      carlet(d, art, x, 14 + (x * (down - 7)) / 111, 9 * Math.sin(t * 5) * (1 - 0.7 * ramp(u, 0.2, 1.2)));
      snow(d, t, 9, 18, 40, 14, 8);
      prize(d, s.caption, s.points, u);
    },
  },

  /** An unlit ride: the car swings up past the pylons. */
  car: {
    durS: 1.6,
    enter: "push-up",
    exit: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const climb = t * 26;
      d.stars(t, 31, 24, -10, 16, 8);
      d.sprite(art("peak"), 58 - climb * 0.35, 4 + climb * 0.3);
      d.sprite(art("valley"), -climb * 0.5, 20 + climb * 0.5);
      // a pylon goes by: the wheels clatter and the car kicks
      const px = lerp(150, -30, ramp(t, 0.1, 1.05));
      pylon(d, px, 2 - px * 0.03, 13);
      const knock = t - lerp(0.1, 1.05, (150 - 34) / 180);
      rope(d, 0, 4, 128, -6);
      const kick = knock > 0 ? 9 * Math.sin(knock * 11) * Math.exp(-knock * 2.4) : 0;
      dusk(d, 58, 72, 1 - 0.45 * ramp(t, 0.1, 0.3));
      lastCar(d, art, 33, 2 + (knock > 0 ? -2 * Math.exp(-knock * 14) : 0), 5 * Math.sin(t * 3.4 + 0.6) + kick);
      snow(d, t, 41, 18, -50, 30, 9);
      split(s.caption);
      d.slam(head, 95, 2, STYLE.title, t - 0.12);
      d.slam(tail, 95, 17, STYLE.title, t - 0.3);
      d.shine(head, 95, 2, STYLE.title, ramp(t, 0.7, 1.1));
      d.shine(tail, 95, 17, STYLE.title, ramp(t, 0.8, 1.2));
      d.shake(t - 0.3 - SLAM_S, 2);
    },
  },

  /** A lit ride is banked: `marks` says how many cars are hanging in the dock. */
  "car-banked": {
    durS: 1.6,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      let n = 0;
      while (s.marks[n]) n++;
      const hit = 0.42;
      const u = t - hit;
      // the wheel that hauls the rope turns behind them, and jolts to a stop
      const turn = u < 0 ? t * 5 : hit * 5 + 0.25 * Math.sin(u * 22) * Math.exp(-u * 6) + u * 0.5;
      d.ring(64, 30, 29, 4, 6);
      d.ring(64, 30, 31, 1, 9);
      for (let i = 0; i < 8; i++) {
        const a = turn + (i * TAU) / 8;
        d.limb(64, 30, 1.6, 64 + Math.cos(a) * 26, 30 + Math.sin(a) * 26, 0.8, 5, MAX);
      }
      for (let x = 0; x < 128; x++) d.rect(x, 30, 1, 2, Math.floor((x + 400 - t * 9) / 5) % 2 ? 9 : 3);
      for (let i = 0; i < n; i++) if (i < n - 1 || u > 0) d.beam(22 + i * 42, 11, Math.PI / 2, 0.62, 30, 9, 4, MAX);
      rope(d, 0, 12, 128, 12, 11);
      for (let i = 0; i < s.marks.length; i++) {
        const x = 22 + i * 42;
        const fresh = i === n - 1;
        if (!s.marks[i]) {
          // an empty berth: a hook, and the outline of what it wants
          const beat = 3 + 2 * Math.sin(t * 8);
          d.rect(x - 1, 11, 3, 3, 8);
          for (let k = 0; k < 20; k += 3) {
            d.rect(x - 10 + k, 18, 2, 1, beat);
            d.rect(x - 10 + k, 29, 2, 1, beat);
          }
          for (let k = 0; k < 11; k += 3) {
            d.rect(x - 10, 18 + k, 1, 2, beat);
            d.rect(x + 10, 18 + k, 1, 2, beat);
          }
          continue;
        }
        const ring = u > 0 ? Math.sin(u * 13 + (fresh ? 0 : 2)) * Math.exp(-u * 2.2) : 0;
        const from = fresh ? 1 - ease.in(ramp(t, 0.02, hit)) : 0;
        carlet(d, art, x + from * 120, 12, fresh ? (u < 0 ? -8 : 16 * ring) : 6 * ring + 1.5 * Math.sin(t * 3 + i));
        if (fresh) {
          d.glow(x, 20, 34, 13 * (1 - ramp(u, 0, 0.3)) * (u > 0 ? 1 : 0));
          d.sparks(x, 12, u, 30, 22, 80, 90, 0.6);
        }
      }
      d.slam(s.caption, 64, 1, lineFor(s.caption), u + 0.08);
      d.shine(s.caption, 64, 1, lineFor(s.caption), ramp(u, 0.35, 0.8));
      d.shake(u, 3);
    },
  },

  /** An instrument read: the glass is falling. */
  baro: {
    durS: 1.35,
    enter: "wipe",
    draw(d, s) {
      const { t } = s;
      d.streaks(t, 31, 16, 0.5, 120, 9, 5);
      // it drops, overshoots, and quivers on STORM
      const drop = ease.back(ramp(t, 0.08, 0.5));
      const quiver = t > 0.4 ? 0.02 * Math.sin(t * 46) * Math.exp(-(t - 0.4) * 2) : 0;
      dial(d, 20, 16, 23, lerp(0.16, 0.92, drop) + quiver);
      d.glow(33, 28, 20, 11 * Math.max(0, Math.sin((t - 0.42) * 16)) * (t > 0.42 ? 1 : 0));
      // the glass catches the lamp
      const gx = lerp(-10, 54, ramp(t, 0.25, 0.75));
      for (let y = 0; y < 32; y++) if ((gx - y * 0.5 - 12) ** 2 + (y - 16) ** 2 < 300) d.rect(gx - y * 0.5 + 8, y, 3, 1, 4, ADD);
      prize(d, s.caption, s.points, t - 0.16, 86, 82);
      d.shake(t - 0.42, 2, 0.2);
    },
  },

  /** An instrument read: the mercury runs for the bulb. */
  thermo: {
    durS: 1.35,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      const fall = ease.inOut(ramp(t, 0.1, 1));
      const end = lerp(120, 38, fall) + Math.sin(t * 30) * (1 - fall);
      // the tube lies along the foot of the panel, its numbers in the glass
      d.rect(12, 22, 116, 10, 1);
      d.rect(12, 21, 116, 1, 12);
      for (let i = 0; i < 6; i++) {
        d.rect(27 + i * 19, 22, 1, 3, 12);
        d.rect(36 + i * 19, 22, 1, 2, 7);
        d.printC(DEGREES[i], 28 + i * 19, 26, STYLE.tiny);
      }
      d.rect(12, 23, end - 11, 9, 0);
      d.gradient(12, 23, end - 12, 8, 15, 7);
      d.rect(end - 2, 23, 2, 8, 15);
      d.disc(9, 25, 10.5, 0);
      d.sphere(9, 25, 9.5, 15, -0.5, -0.6, 0.7);
      // frost follows it along the glass
      for (let i = 0; i < 30; i++) {
        const x = 127 - i * 2.9;
        const grown = ramp(end, x + 4, x - 14);
        const long = grown * (2 + 7 * rnd(i + 50));
        d.line(x, 21, x - long * 0.5, 21 - long, 15, 5);
        d.line(x - long * 0.25, 21 - long * 0.5, x + long * 0.3, 21 - long * 0.9, 12, 4);
      }
      const u = t - 0.5;
      if (u < 0) {
        d.slam(s.caption, 66, 3, titleFor(s.caption), t - 0.04);
        d.shake(t - 0.04 - SLAM_S);
        return;
      }
      d.printC(s.caption, 66, 0, STYLE.small);
      d.slam(s.points, 66, 8, numberFor(s.points), u);
      d.shine(s.points, 66, 8, numberFor(s.points), ramp(u, 0.35, 0.75));
      d.shake(u - SLAM_S, 2);
    },
  },

  /** An instrument read: the cups whip round. */
  anemo: {
    durS: 1.35,
    enter: "wipe-left",
    draw(d, s) {
      const { t } = s;
      const spin = t * 5 + 9 * t * t;
      d.streaks(t, 33, 34, Math.PI + 0.06, 260, 26, 6);
      // the blur they leave, then the cups themselves
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * TAU;
        d.plot(105 + Math.cos(a) * 20, 13 + Math.sin(a) * 4.8, 3 + 5 * ramp(t, 0.2, 0.7), MAX);
      }
      cups(d, 105, 13, 20, spin, 8);
      d.streaks(t, 37, 12, Math.PI + 0.06, 420, 30, 12);
      prize(d, s.caption, s.points, t - 0.12, 38, 76);
    },
  },

  /** All three read: a FORECAST, with what the last of them paid. The caption
   * ends in the new bonus multiplier. */
  forecast: {
    durS: 2.1,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const shut = 0.64;
      const close = ease.in(ramp(t, shut - 0.16, shut));
      if (close < 1) {
        // three needles hunting; each stops dead with a flash
        for (let i = 0; i < 3; i++) {
          const k = t - 0.14 - i * 0.13;
          const x = lerp(21 + i * 43, 64, close);
          dial(d, x, 16, 15.5, k < 0 ? 0.5 + 0.48 * Math.sin(t * 17 + i * 2) : 0.65 + 0.3 * (i - 1) + 0.06 * Math.sin(k * 50) * Math.exp(-k * 9));
          d.glow(x, 16, 26, k > 0 ? 14 * (1 - ramp(k, 0, 0.22)) : 0);
        }
        return;
      }
      const u = t - shut;
      const times = u - 0.62;
      // the barograph draws what is coming: a flat night, then a cliff
      const drawn = 128 * ramp(u, -0.05, 0.5);
      for (let x = 0; x < 128; x++) {
        if (x % 16 === 0) d.rect(x, 20, 1, 12, 3);
        if (x >= drawn) continue;
        const y = 27 + 2 * wave((x + t * 40) * 0.11) + 1.5 * wave((x + t * 40) * 0.29);
        d.rect(x, y, 1, 32 - y, 4, MAX);
        d.plot(x, y, 9);
      }
      d.rays(106, 16, 12, t * 1.2, 6 * ramp(times, -0.05, 0.1), 12);
      d.ring(64, 16, u * 190, 4, 14 * (1 - ramp(u, 0, 0.45)), MAX);
      d.sparks(64, 16, u, 60, 34, 150, 40, 0.8);
      split(s.caption);
      prize(d, head, s.points, u, 44, 86);
      d.enter("BONUS", 107, 2, STYLE.small, times + 0.12, "drop", 0.02);
      d.punch(tail, 107, 20, STYLE.title, 1.5, times);
      d.sparks(107, 20, times - SLAM_S, 130, 26, 90, 60, 0.6);
      d.flash(15 * (1 - ramp(u, 0, 0.12)));
      d.shake(times - SLAM_S, 4);
    },
  },

  /** Off the terrace at speed: a ski jump into the night. */
  launch: {
    durS: 1.7,
    enter: "flash",
    exit: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const off = 0.3;
      const u = t - off;
      const fly = ease.out(ramp(u, 0, 1.1));
      d.stars(t, 51, 34, -60 - 60 * fly, 26 + 40 * fly, 10);
      if (u > 0) aurora(d, t, 7 * ramp(u, 0.05, 0.4), 12, 2, 15);
      // the mountain and the valley drop away beneath
      d.sprite(art("peak"), lerp(66, 20, fly), lerp(12, 30, fly));
      d.sprite(art("valley"), lerp(0, -40, fly), lerp(21, 27, fly));
      // the deck: a striped lip that the camera leaves behind
      const sx = -fly * 190;
      const sy = fly * 40;
      if (sx > -90)
        for (let x = 0; x < 66; x++) {
          const k = x / 65;
          const y = 7 + 17 * Math.sin(Math.min(1, k * 1.15) * 1.5) - 5 * ramp(k, 0.72, 1) ** 2 + sy;
          d.rect(x + sx, y, 1, 3, 15);
          d.rect(x + sx, y + 3, 1, 3, Math.floor((x + y) / 4) % 2 ? 13 : 3);
          if (x % 11 < 2) d.rect(x + sx, y + 6, 1, 32, 6);
          else if ((x + Math.floor(y)) % 11 < 1) d.rect(x + sx, y + 6, 1, 3, 4);
        }
      const k = Math.max(0, t / off);
      const run = k < 1 ? k * k : 1;
      const jump = ramp(u, 0, 0.45);
      const gx = u < 0 ? lerp(-6, 62, run) : lerp(62, 27, ease.inOut(jump));
      const gy = u < 0 ? 7 + 17 * Math.sin(Math.min(1, run * 1.15) * 1.5) - 5 * ramp(run, 0.72, 1) ** 2 - 5 : lerp(14, 13, jump) - 5 * Math.sin(jump * Math.PI) + 1.5 * Math.sin(t * 5);
      const r = u < 0 ? 4.5 : lerp(4.5, 10, ease.back(ramp(u, 0.05, 0.5)));
      // its wake, from the lip to here
      if (u > 0) {
        d.beam(gx + 26, gy - 13, 2.68, 0.3, 90, 15, 1, MAX, 26);
        for (let i = 0; i < 5; i++) d.line(gx - 6, gy + (i - 2) * 3.4 + 3, gx - 60, gy + (i - 2) * 6 + 27, 13, 0);
      } else d.line(gx, gy, gx - 26, gy - 8, 13, 0);
      d.disc(gx, gy, r + 1, 0);
      steelBall(d, gx, gy, r);
      d.flash(13 * (1 - ramp(u, 0, 0.1)) * (u > 0 ? 1 : 0));
      dusk(d, 42, 58, 1 - 0.5 * ramp(u, 0.1, 0.25));
      prize(d, s.caption, s.points, u - 0.16, 77, 70);
      d.shake(u, 4, 0.25);
    },
  },

  /** A launch with every car running: the ball comes down on the summit. */
  "summit-jackpot": {
    durS: 2.3,
    enter: "flash",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.42;
      const u = t - hit;
      const words = 0.4;
      d.stars(t, 3, 34, 0, 0, 9);
      aurora(d, t * 1.5, 9 * (1 - ramp(u, 0, 0.1)), 13, 2, 14);
      if (u > 0) {
        d.rays(67, 4, 16, t * 1.3, 13, 3);
        d.glow(67, 4, 80, 15 * (1 - ramp(u, 0, 0.6)));
      }
      mountain(d, art, 22, 7 + (u > 0 ? 2 * Math.sin(u * 40) * Math.exp(-u * 9) : 0));
      if (u < 0) {
        // over the whole panel in one high lob, growing as it comes
        const k = t / hit;
        const x = lerp(-10, 67, k);
        const y = lerp(30, 3, k) - 52 * k * (1 - k);
        for (let i = 9; i > 0; i--) {
          const q = Math.max(0, k - i * 0.035);
          d.disc(lerp(-10, 67, q), lerp(30, 3, q) - 52 * q * (1 - q), 4.5 - i * 0.4, 13 - i, MAX);
        }
        d.disc(x, y, 6.5, 0);
        steelBall(d, x, y, 5.5);
        return;
      }
      d.sparks(67, 4, u, 800, 46, 170, 50, 1.1);
      d.fade(lerp(1, 0.42, ramp(u, words - 0.05, words + 0.1)));
      for (let i = 0; i < 6; i++) d.sparks(i % 2 ? 108 - i * 3 : 20 + i * 3, 12 + (i % 3) * 5, u - 0.3 - i * 0.2, i * 60, 26, 110, 60, 0.9);
      d.ring(67, 4, u * 150, 5, 15 * (1 - ramp(u, 0, 0.5)), MAX);
      d.marquee(t, 14);
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      prize(d, s.caption, s.points, u - words, 64, 124);
      d.shake(u, 5, 0.35);
    },
  },

  /** The wind has won: the car is shut. */
  gale: {
    durS: 1.7,
    enter: "wipe",
    exit: "wipe",
    draw(d, s) {
      const { t, art } = s;
      d.sprite(art("valley"), -(t * 20), 21);
      d.fade(0.6);
      d.streaks(t, 21, 60, 0.12, 420, 40, 9);
      snow(d, t, 81, 40, 330, 50, 11);
      const sway = 9 + 7 * Math.sin(t * 9) + 1.5 * Math.sin(t * 31);
      rope(d, 0, 3 + Math.sin(t * 24), 28, 1);
      rope(d, 28, 1, 128, -6);
      lastCar(d, art, 28, 1, sway, t > 0.35 && Math.floor(t * 17) % 3 === 0 ? -5 : 0);
      d.streaks(t, 121, 26, 0.12, 620, 46, 13);
      dusk(d, 52, 66, 1 - 0.45 * ramp(t, 0.05, 0.2));
      // the word leans and rattles like a loose sign
      const land = clamp01((t - 0.08) / SLAM_S);
      if (t > 0.08) {
        const rattle = Math.sin(t * 52) * (0.4 + Math.max(0, Math.sin(t * 9)));
        d.printZoom(s.caption, 93 + rattle, 10, STYLE.title, lerp(4.4, 1.45, land * land), t < 0.28 ? 15 : -1, 0.22 + 0.16 * Math.sin(t * 9));
      }
      d.slam(s.sub, 93, 22, fit(s.sub, 70, LINE_SIZES), t - 0.38);
      d.shake(t - 0.08 - SLAM_S, 4, 0.3);
      d.shake(t - 0.9, 2, 0.3);
    },
  },

  /** The cornice: a crack runs, the slab drops, and the cloud buries us. */
  avalanche: {
    durS: 2.3,
    enter: "push-right",
    exit: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const snap = 0.42;
      const u = t - snap;
      const white = 0.86;
      if (t < white) {
        d.stars(t, 61, 26, 0, 0, 8);
        const drop = u > 0 ? u * u * 260 : 0;
        const settle = 1.5 * ramp(t, 0.12, snap);
        // the broken half goes; what is left of the crag stays
        d.stamp(art("cornice"), 52 + drop * 0.3, 23 + settle + drop, 1.55, drop * 0.006);
        if (u < 0) {
          // the crack runs from the brow to the throat
          const run = ramp(t, 0.1, 0.32) * 11;
          let x = 72;
          let y = -1;
          for (let i = 0; i < run; i++) {
            const nx = x - 1.5 - rnd(i + 5) * 5 + (i % 3 ? 0 : 5);
            const ny = y + 2.6;
            for (let w = -1; w <= 1; w++) d.line(x + w, y, nx + w, ny, 0, 0, 0);
            d.line(x + 2, y, nx + 2, ny, 7, 7, 0);
            x = nx;
            y = ny;
          }
          if (run < 11) d.glow(x, y, 9, 14);
          d.sparks(62, 24, t - 0.16, 20, 22, 40, 130, 0.6, 13);
          d.shake(t - 0.1, 1.8, 0.6);
          return;
        }
        d.sparks(64, 14, u, 24, 34, 150, 120, 0.7);
        // and then everything comes at once, from there to here
        const k = u / (white - snap);
        for (let i = 0; i < 16; i++) {
          const late = (i % 11) / 11;
          const q = clamp01((k - late * 0.45) / (1 - late * 0.45)) ** 1.7;
          if (q <= 0) continue;
          d.stamp(art("billow"), lerp(50 + rnd(i) * 40, (i % 2 ? 2 : -12) + (i % 8) * 19, q), lerp(6 + rnd(i + 9) * 12, i < 8 ? 4 : 22, q), lerp(0.35, 1.75, q), 0, t * 11 + i);
        }
        d.flash(15 * ramp(k, 0.86, 1));
        d.shake(u, 4, 0.5);
        return;
      }
      const w = t - white;
      billows(d, art, t, 13, 1.45, 95);
      pit(d, 84, lerp(1, 0.3, ramp(w, 0.02, 0.2)));
      snow(d, t, 71, 30, 90, 60, 9);
      d.flash(15 * (1 - ramp(w, 0, 0.2)));
      award(d, s, w - 0.08);
      d.shake(w, 4, 0.5);
    },
  },

  /** Down off the terrace while the snow runs: one perfect crystal. */
  "snow-jackpot": {
    durS: 1.9,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const burst = 0.44;
      const u = t - burst;
      if (u < 0) {
        // it comes out of the dark, turning, until it fills the panel
        const k = ease.in(t / burst);
        snow(d, t, 91, 30, 0, 50, 9);
        d.glow(64, 16, 20 + 60 * k, 9);
        flake(d, 64, 16, lerp(3, 46, k), t * 2.2, 15);
        return;
      }
      d.rays(64, 16, 12, t * 0.9, 5, 4);
      snow(d, t, 91, 24, -6, 30, 7);
      // and there are others, falling either side
      for (let i = 0; i < 6; i++) {
        const fall = t * (22 + 9 * rnd(i)) + i * 17;
        const y = fall - Math.floor(fall / 56) * 56 - 12;
        flake(d, i % 2 ? 112 + 8 * Math.sin(i * 2 + t) : 15 + 8 * Math.sin(i * 2 + t), y, 8 + 6 * rnd(i + 3), t * (i % 2 ? 1.4 : -1.1) + i, 12);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.2;
        const r = 110 * (1 - Math.exp(-u * 2.6));
        flake(d, 64 + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.5, 4 + 2 * rnd(i), u * 7 + i, 15 * (1 - ramp(u, 0.3, 0.9)));
      }
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      prize(d, s.caption, s.points, u - 0.1);
      d.shake(u, 5, 0.3);
    },
  },

  /** The refuge: the door opens and its light falls across the snow. */
  shelter: {
    durS: 1.55,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      d.gradient(0, 24, 128, 8, 5, 2);
      d.streaks(t, 23, 26, Math.PI - 0.25, 170, 12, 7);
      const open = ease.out(ramp(t, 0.22, 0.42));
      const flicker = 1 + 0.07 * Math.sin(t * 31) + 0.05 * Math.sin(t * 47);
      // the light runs out of the doorway along the ground
      for (let y = 25; y < 32 && open > 0; y++) {
        const far = 50 + (y - 25) * 11;
        for (let x = 32; x < far * open; x++) d.plot(x, y, 12 * flicker * (1 - (x - 32) / (far - 30)), MAX);
      }
      const hut = art("bothy");
      d.carve(hut, 0, 0);
      d.sprite(hut, 0, 0);
      if (open > 0) {
        d.rect(21, 16, 10 * open, 16, 15);
        d.gradient(21, 16, 10 * open, 16, 15, 12);
        d.glow(26, 24, 22, 8 * open * flicker);
      }
      // somebody makes it home
      const walk = ramp(t, 0, 0.62);
      if (walk < 1) {
        const x = lerp(70, 20, walk);
        d.carve(art("walker"), x, 13, t * 7, 1, 0);
        d.sprite(art("walker"), x, 13, t * 7, 0, open > 0 ? 2 : 0);
      }
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.9 + i / 5) % 1;
        d.disc(40 + k * 12, 1 - k * 5, 1.5 + k * 2.5, 9 * (1 - k), MAX);
      }
      dusk(d, 52, 66, 1 - 0.55 * ramp(t, 0.4, 0.55));
      prize(d, s.caption, s.points, t - 0.46, 90, 74);
    },
  },

  /** Hot tea, poured from a height. */
  brew: {
    durS: 1.55,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const pour = Math.min(ramp(t, 0.1, 0.25), 1 - ramp(t, 0.6, 0.72));
      const away = ease.in(ramp(t, 0.66, 0.95));
      d.glow(26, 34, 54, 7);
      const mug = art("mug");
      d.carve(mug, 3, 11);
      d.sprite(mug, 3, 11);
      const full = ramp(t, 0.18, 0.66);
      d.rect(lerp(16, 7, full), 14, lerp(2, 20, full), 2, 13);
      const kx = 13 + away * 60;
      const ky = -19 - away * 26 + (1 - pour) * 2;
      if (pour > 0.6) {
        // the stream: thick, bright, and never still
        for (let y = 5; y < 15; y++) d.rect(19.5 - (y - 5) * 0.35 + 0.5 * Math.sin(y + t * 50), y, 3, 1, (y + Math.floor(t * 40)) % 4 ? 15 : 10);
        d.sparks(18, 13, ((t * 5) % 1) * 0.3, Math.floor(t * 5) * 20, 9, 34, 130, 0.3);
      }
      const pot = art("kettle");
      if (away < 1) {
        d.carve(pot, kx, ky, pour * 2.4);
        d.sprite(pot, kx, ky, pour * 2.4);
      }
      // steam, more of it as the mug fills
      const heat = ramp(t, 0.3, 0.9);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 26; k++) {
          const y = 12 - k * 0.6;
          const x = 8 + i * 6 + Math.sin(k * 0.28 - t * 7 + i * 1.9) * (1 + k * 0.14) + k * 0.22 * i;
          d.disc(x, y, 0.8 + k * 0.05, 13 * heat * (1 - k / 30), MAX);
        }
      dusk(d, 44, 60, 1 - 0.7 * ramp(t, 0.5, 0.7));
      prize(d, s.caption, s.points, t - 0.5, 86, 82);
    },
  },

  /** Stores by rope: the car stops overhead and lets two crates down. */
  resupply: {
    durS: 1.6,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const crate = art("crate");
      d.stars(t, 71, 20, 0, 0, 7);
      d.sprite(art("valley"), 20, 21);
      for (let x = 0; x < 128; x++) {
        const y = 29 + 1.3 * Math.sin(x * 0.13 + 1) + (x > 62 ? (x - 62) * 0.03 : 0);
        d.rect(x, y, 1, 1, 15);
        d.rect(x, y + 1, 1, 32 - y, 10);
      }
      const over = lerp(17, 45, ease.inOut(ramp(t, 0.36, 0.6)));
      for (let i = 0; i < 2; i++) {
        const land = 0.34 + i * 0.44;
        const u = t - land;
        if (u < -0.28) continue;
        const cx = i ? 45 : 17;
        const y = lerp(-16, 13, ease.out(ramp(u, -0.28, 0)));
        // the hook goes down with its load and comes back up without it
        const hook = u < 0 ? y - 13 : 0 - 26 * ramp(u, 0.04, 0.24);
        const sway = u < 0 ? 0 : 2 * Math.sin(u * 20);
        d.line(cx, 0, cx + sway, hook + 1, 13);
        d.sprite(art("hook"), cx - 4 + sway, hook);
        if (u < 0.04) {
          d.line(cx, hook + 8, cx - 12, y + 1, 15);
          d.line(cx, hook + 8, cx + 12, y + 1, 15);
        }
        d.carve(crate, cx - 16, y, i);
        d.sprite(crate, cx - 16, y, i);
        if (u >= 0.04) {
          // the sling lies slack on the lid
          d.rect(cx - 6, y - 1, 11, 1, 12);
          d.rect(cx - 2, y - 2, 5, 1, 14);
        }
        d.glow(cx, 30, 34, u > 0 ? 9 * (1 - ramp(u, 0, 0.2)) : 0);
        if (u > 0 && u < 0.7)
          for (let k = 0; k < 16; k++) {
            const way = k % 2 ? 1 : -1;
            const go = (1 - Math.exp(-u * 6)) * (4 + 16 * rnd(k + i * 20));
            d.disc(cx + way * (12 + go), 30 - go * 0.9 * rnd(k + 4), 4.5 * (1 - u / 0.7) + 0.5, 15 * (1 - u / 0.9), MAX);
          }
        d.shake(u, 3, 0.16);
      }
      // the car's floor fills the top of the picture, lamps and all
      lastCar(d, art, over, -25 - 3 * ramp(t, 1.05, 1.6), 3 * Math.sin(t * 6));
      dusk(d, 62, 74, 1 - 0.65 * ramp(t, 0.36, 0.5));
      snow(d, t, 73, 20, -14, 30, 9);
      prize(d, s.caption, s.points, t - 0.46, 96, 62);
    },
  },

  /** The station log: the night written up, line by line, and signed. */
  log: {
    durS: 1.65,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const done = 0.5;
      const lamp = 1 + 0.05 * Math.sin(t * 29) + 0.04 * Math.sin(t * 43);
      d.rect(0, 0, 128, 32, 11 * lamp);
      d.glow(16, 2, 60, 4 * lamp);
      d.gradient(0, 0, 4, 32, 4, 2);
      d.rect(4, 0, 1, 32, 7);
      for (let i = 0; i < 4; i++) d.rect(7, 6 + i * 6, 121, 1, 8);
      // three lines of small, hurried handwriting
      const at = ramp(t, 0.02, done) * 2.99;
      let tipX = 10;
      let tipY = 4;
      for (let i = 0; i <= Math.min(2, Math.floor(at)); i++) {
        const go = Math.min(1, at - i) * (72 + 34 * rnd(i + 2));
        for (let x = 0; x < go; x++) {
          const y = 3.5 + i * 6 + 2 * wave(x * 1.3 + i) * (0.6 + 0.4 * wave(x * 0.31));
          if (wave(x * 0.37 + i * 5) > -0.75) d.rect(10 + x, y, 1, 2, 1);
          tipX = 10 + x;
          tipY = y + 1;
        }
      }
      // and the keeper's name under them, with a flourish
      const name = 160 * ramp(t, done + 0.1, 1.15);
      for (let i = 0; i < name; i++) {
        const loop = i * 0.24;
        const big = i < 28 ? 4.6 : i > 76 && i < 102 ? 3.9 : 2.1;
        const fall = wave(loop);
        if (i < 128) {
          tipX = 11 + i * 0.24 + big * 0.8 * fall;
          tipY = 25.5 - big * wave(loop + 1.6);
        } else {
          tipX = 43 - (i - 128) * 1.1;
          tipY = 30 - 1.4 * wave((i - 128) * 0.1);
        }
        d.rect(tipX, tipY, fall > 0.2 ? 2 : 1, 1, 0);
      }
      dusk(d, 46, 62, 1 - 0.72 * ramp(t, done, done + 0.14));
      const off = ease.in(ramp(t, 1.15, 1.5));
      if (off < 1) {
        const pencil = art("pencil");
        const px = tipX - off * 30;
        const py = tipY - 30 - off * 40 + (off ? 0 : 0.8 * Math.sin(t * 60));
        d.carve(pencil, px + 1, py, 0, 1, 4);
        d.sprite(pencil, px, py);
      }
      prize(d, s.caption, s.points, t - done - 0.04, 91, 72);
    },
  },

  /** LAST CAR UP: three cars come up the ropes straight at us. */
  "last-car-up": {
    durS: 2.4,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.95;
      // from the top, looking down: the valley's lamps, and three ropes
      for (let i = 0; i < 30; i++) {
        const a = rnd(i * 2) * TAU;
        const q = 4 + 22 * rnd(i * 2 + 1);
        d.plot(64 + Math.cos(a) * q * 2.2, 27 + Math.sin(a) * q * 0.25, 5 + 9 * rnd(i + 60) * (0.6 + 0.4 * Math.sin(t * 5 + i)));
      }
      d.streaks(t, 31, 10, Math.PI / 2, 90, 8, 6);
      for (let i = 0; i < 3; i++) for (let w = 0; w < 2; w++) d.line(64 + w, 26, 64 + w + ROPES[i] * 80, -12, 3, 14);
      const front = art("car-front");
      for (let i = 0; i < 3; i++) {
        const k = ramp(t, i * 0.18, 0.58 + i * 0.19);
        if (k <= 0 || k >= 1) continue;
        const size = nearing(k);
        const x = 64 + ROPES[i] * 62 * size;
        const y = lerp(27, 11, Math.min(1, size)) + 4 * size;
        d.glow(x, y + 4 * size, 26 * size + 4, 7);
        d.stamp(front, x, y, size, 0.07 * Math.sin(t * 20 + i * 2));
      }
      if (u < 0) {
        d.shake(t - 0.5, 3, 0.12);
        d.shake(t - 0.72, 3, 0.12);
        return;
      }
      // they keep coming, behind the words
      for (let i = 0; i < 4; i++) {
        const k = (u * 0.62 + i / 4) % 1;
        const size = nearing(k);
        d.stamp(front, 64 + (i % 2 ? 1 : -1) * (6 + 52 * size), lerp(27, 12, Math.min(1, size)) + 4 * size, size, 0.08 * Math.sin(t * 9 + i));
      }
      pit(d, 92, 0.3);
      d.marquee(t, 13);
      d.flash(15 * (1 - ramp(u, 0, 0.18)));
      award(d, s, u - 0.06, 64, 122);
      d.shake(u, 5, 0.35);
    },
  },

  /** A ride while every car is running: up, and out through the roof. */
  "ride-jackpot": {
    durS: 1.9,
    enter: "push-up",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const k = ramp(t, -0.1, 0.56);
      d.streaks(t, 31, 40, Math.PI / 2, 260, 20, 9 - 3 * ramp(t, 0.4, 0.6));
      d.line(64, 0, 64, 31, 12);
      const u = t - 0.5;
      if (u > 0) {
        d.rays(64, 34, 14, t * 1.4, 5, 6);
        // the others follow it up, one each side
        for (let i = 0; i < 4; i++) {
          const go = ((u * 0.9 + i * 0.27) % 1.1) / 1.1;
          const x = i % 2 ? 121 : 6;
          d.line(x, 0, x, 31, 5);
          carlet(d, art, x, lerp(36, -24, go), 7 * Math.sin(t * 8 + i));
        }
      }
      if (k < 1) {
        const y = lerp(34, -40, ease.inOut(k) * 0.5 + k * 0.5);
        d.glow(64, y + 30, 60, 9);
        d.stamp(art("car-front"), 64, y + 18, 1.35, 0.05 * Math.sin(t * 30));
        d.sparks(64, y + 40, t - 0.1, 44, 26, 80, 90, 0.5);
      }
      d.sparks(64, 30, u, 90, 40, 150, 70, 0.9);
      d.sparks(64, 30, u - 0.4, 190, 30, 130, 70, 0.9);
      prize(d, s.caption, s.points, u);
      d.shake(u - 0.02, 4, 0.25);
    },
  },

  /** The mode ends: the car comes in, and then what it was all worth. */
  "last-car-over": {
    durS: 2.6,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const dock = 0.55;
      const u = t - dock;
      d.stars(t, 31, 26, -4, 0, 8);
      d.glow(112, 20, 50, 7);
      // the landing stage and its lamp
      const hut = art("station");
      d.carve(hut, 94, 2);
      d.sprite(hut, 94, 2);
      d.sprite(art("valley"), 0, 22);
      rope(d, 0, 5, 128, -1, 11);
      const x = u < 0 ? lerp(-34, 40, ease.out(t / dock)) : 40;
      const sway = u < 0 ? -10 * ramp(t, 0, dock) : 13 * Math.cos(u * 6.5) * Math.exp(-u * 1.7) * -1;
      if (t < 1.2) {
        lastCar(d, art, x, 2, sway);
        d.sparks(50, 4, u, 30, 20, 70, 110, 0.6);
        d.shake(u, 3, 0.2);
        d.rect(0, 21, 128, 11, 6 * ramp(t, 0.2, 0.4), SUB);
        d.slam(s.caption, 64, 22, lineFor(s.caption), t - 0.35);
        return;
      }
      const w = t - 1.2;
      lastCar(d, art, x, 2, sway);
      d.fade(lerp(1, 0.22, ramp(w, 0, 0.15)));
      snow(d, t, 33, 22, -12, 22, 9);
      total(d, s, w);
    },
  },

  /** Everything is in the log: the sky wants looking at. */
  "aurora-ready": {
    durS: 1.7,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 3, 30, -1, 0, 9);
      aurora(d, t * 1.5, 11 * ramp(t, 0, 0.4) - 4 * ramp(t, 0.4, 0.6), 17, 3, 20);
      d.slam(s.caption, 64, 1, titleFor(s.caption), t - 0.35);
      d.shine(s.caption, 64, 1, titleFor(s.caption), ramp(t, 0.9, 1.4));
      // the bothy's lamp is going like a beacon at the left
      const beat = Math.max(0, Math.sin(t * 9));
      const up = ease.out(ramp(t, 0.1, 0.5));
      const hut = art("bothy");
      const y = lerp(34, 11, up);
      d.carve(hut, -3, y);
      d.sprite(hut, -3, y);
      d.disc(23, y + 12, 5, 1);
      d.disc(23, y + 12, 3.6, 9 + 6 * beat);
      d.glow(23, y + 12, 24 + 8 * beat, 4 + 7 * beat);
      const sub = fit(s.sub, 62, LINE_SIZES);
      const gap = s.sub.lastIndexOf(" ");
      if (gap > 0) {
        d.enter(s.sub, 86, 18, sub, t - 0.6, "rise", 0.02);
        for (let i = 0; i < 6; i++) {
          // chevrons run along the foot of the panel to the door
          const cx = 122 - (((t * 46 + i * 12) % 72) + 72) % 72;
          const v = 14 * ramp(t, 0.5, 0.7) * Math.min(1, (126 - cx) / 20);
          for (let k = -3; k <= 3; k++) {
            d.plot(cx + Math.abs(k), 28 + k, v);
            d.plot(cx + Math.abs(k) + 1, 28 + k, v);
          }
        }
      }
      d.shake(t - 0.35 - SLAM_S, 2);
    },
  },

  /** THE AURORA: the sky comes down over the peak. */
  aurora: {
    durS: 2.6,
    enter: "dissolve",
    exit: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const wake = 0.5;
      const u = t - wake;
      d.stars(t, 3, 40, 0, 0, 11 - 4 * ramp(u, 0, 0.5));
      if (u < 0) {
        // a hush: the peak is a shadow, a light gathers behind it
        d.glow(67, 20, 40 + 40 * ramp(t, 0.1, wake), 11 * ramp(t, 0.05, wake));
        d.sprite(art("peak"), 22, 7, 0, 0, -8);
        d.carve(art("post"), 61, 2);
        d.sprite(art("post"), 61, 2);
        d.shake(t - 0.3, 1.5, 0.6);
        return;
      }
      const words = ramp(u, 0.74, 0.94);
      const drop = ease.out(ramp(u, 0, 0.7));
      aurora(d, t * 1.9, 15, lerp(8, 27, drop), 4, 26);
      d.sprite(art("peak"), 22, lerp(7, 20, ease.inOut(ramp(u, 0.1, 0.8))), 0, 0, -3);
      pit(d, 88, lerp(1, 0.34, words));
      d.flash(15 * (1 - ramp(u, 0, 0.22)));
      d.slam(s.caption, 64, 3, titleFor(s.caption), u - 0.76);
      d.shine(s.caption, 64, 3, titleFor(s.caption), ramp(u, 1.3, 1.8));
      d.slam(s.sub, 64, 20, lineFor(s.sub), u - 1);
      d.shake(u - 0.76 - SLAM_S, 4, 0.3);
    },
  },

  /** The wizard mode ends: the sun does it. */
  "aurora-over": {
    durS: 2.9,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const up = ease.inOut(ramp(t, 0, 1.3));
      const sunY = lerp(34, 9, up);
      aurora(d, t, 7 * (1 - ramp(t, 0.1, 0.9)), 16, 2, 16);
      d.glow(91, sunY, 120, 9 * up);
      d.rays(91, sunY, 18, t * 0.35, 9 * up, 11);
      d.disc(91, sunY, 10.5, 15);
      d.sprite(art("peak"), 22, 8, 0, 0, lerp(-7, 0, up));
      d.carve(art("post"), 61, 3);
      d.sprite(art("post"), 61, 3);
      d.sprite(art("valley"), 0, 23, 0, 0, lerp(-4, 1, up));
      if (t < 1.3) {
        d.rect(0, 20, 128, 12, 7 * ramp(t, 0.25, 0.45), SUB);
        d.slam(s.caption, 64, 22, lineFor(s.caption), t - 0.35);
        d.shine(s.caption, 64, 22, lineFor(s.caption), ramp(t, 0.7, 1.2));
        return;
      }
      d.fade(lerp(1, 0.38, ramp(t, 1.3, 1.45)));
      total(d, s, t - 1.3);
    },
  },

  /** Skill shot: the ball jumps for the last car and makes the roof. */
  "last-car": {
    durS: 1.65,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const land = 0.42;
      const u = t - land;
      d.stars(t, 21, 26, -30, 10, 8);
      d.sprite(art("valley"), -t * 30, 21 + t * 3);
      rope(d, 0, 9, 128, -4);
      const px = 33;
      const dip = u > 0 ? 5 * Math.sin(Math.min(1, u * 5) * Math.PI) * Math.exp(-u * 3) : 0;
      const deg = u < 0 ? 4 * Math.sin(t * 5) : 13 * Math.sin(u * 7) * Math.exp(-u * 2);
      dusk(d, 58, 72, 0.5);
      lastCar(d, art, px, 5 + dip, deg);
      const bx = u < 0 ? lerp(-12, 49, t / land) : 49 - deg * 0.2;
      const by = u < 0 ? lerp(34, 6, t / land) - 34 * (t / land) * (1 - t / land) : 6.5 + dip - 4 * Math.abs(Math.sin(u * 11)) * Math.exp(-u * 5);
      if (u < 0)
        for (let i = 6; i > 0; i--) {
          const q = Math.max(0, t / land - i * 0.05);
          d.disc(lerp(-12, 49, q), lerp(34, 6, q) - 34 * q * (1 - q), 4 - i * 0.5, 11 - i, MAX);
        }
      d.disc(bx, by, 6.6, 0);
      steelBall(d, bx, by, 5.6);
      if (u > 0) {
        // the roof's load of snow goes everywhere
        d.sparks(48, 12, u, 50, 34, 85, 120, 0.8);
        for (let i = 0; i < 7; i++) d.disc(47 + (i - 3) * (4 + u * 26), 11 - 6 * Math.sin(u * 5) + u * u * 60, 3.4 * (1 - ramp(u, 0, 0.5)), 15 * (1 - ramp(u, 0, 0.6)), MAX);
        d.glow(44, 8, 44, 14 * (1 - ramp(u, 0, 0.2)));
      }
      award(d, s, u - 0.14, 95, 64);
      d.shake(u, 3, 0.2);
    },
  },

  /** A kickback: canvas takes the hit and throws it straight back. */
  windbreak: {
    durS: 1.4,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const hit = 0.2;
      const u = t - hit;
      // how far the cloth is pushed in, ringing as it lets go
      const give = u < 0 ? 0 : Math.cos(u * 15) * Math.exp(-u * 4.5) * 9;
      d.streaks(t, 31, 24, 0.15, 220, 20, 6);
      for (let y = 1; y < 31; y++)
        for (let x = 3; x < 50; x++) {
          const edge = Math.min(1, (x - 3) / 12, (50 - x) / 12) * Math.min(1, y / 9, (31 - y) / 9);
          const pull = give * edge * edge;
          const near = ((x - 26) ** 2 + ((y - 16) * 1.4) ** 2) / 300;
          const sway = 1.6 * Math.sin(y * 0.24 - t * 9 + x * 0.06) * edge;
          const band = Math.floor((x + sway + pull * (x < 26 ? 1 : -1) + 2) / 8) % 2;
          const fold = Math.sin(x * 0.3 + y * 0.24 - t * 9) * 2.2;
          d.plot(x, y, (band ? 12 : 5) + fold + (near < 1 ? -pull * 0.8 * (1 - near) : pull * 0.3));
        }
      // the posts and their guys
      for (let i = 0; i < 2; i++) {
        const x = i ? 50 : 1;
        d.rect(x - 1, 0, 4, 32, 0);
        d.gradient(x, 0, 2, 32, 15, 9);
      }
      d.line(52, 2, 64, 31, 9, 4);
      const bx = u < 0 ? lerp(132, 27, t / hit) : lerp(27, 150, ease.in(ramp(u, 0.06, 0.34)));
      const by = 16 + (u < 0 ? 0 : 3 * ramp(u, 0, 0.3));
      const r = u < 0 ? lerp(4, 7, t / hit) : 7 + 9 * ramp(u, 0.06, 0.34);
      d.line(bx + (u < 0 ? 30 : -34), by, bx, by, 0, 13);
      if (bx < 145) {
        d.disc(bx, by, r + 1, 0);
        steelBall(d, bx, by, r);
      }
      d.glow(27, 16, 44, 13 * (1 - ramp(u, 0, 0.2)) * (u > 0 ? 1 : 0));
      award(d, s, u - 0.2, 90, 74);
      d.shake(u, 4, 0.25);
    },
  },

  /** The service tunnel: a boarded floor under a rough arch of rock, its props
   * and lamps going by, and the way out rushing up. */
  gallery: {
    durS: 1.6,
    enter: "iris",
    exit: "iris",
    draw(d, s) {
      const { t } = s;
      const go = t * 7.5;
      const out = ramp(t, 0.1, 0.62);
      const mouth = 0.05 + 0.75 * ease.in(out);
      // the passage bends as we go
      const ox = Math.round(CAVE_X + 15 * Math.sin(t * 2.6 + 0.5) * (1 - 0.7 * out));
      const oy = Math.round(CAVE_Y + 1.5 * Math.sin(t * 9));
      for (let y = 0; y < DMD_ROWS; y++) {
        let i = (y - 14 + oy) * CAVE_W + ox - 64;
        for (let x = 0; x < DMD_COLS; x++, i++) {
          const q = CAVE[i];
          if (q < mouth) {
            d.plot(x, y, 15);
            continue;
          }
          const deep = 2.2 / q + go;
          const rib = deep - Math.floor(deep);
          const part = CAVE_PART[i];
          // boards underfoot and two rails; rock and timber everywhere else
          const v = part === 2 ? 13 : part === 1 ? (rib < 0.12 ? 1 : 6) : rib < 0.24 ? 13 : 3 + 3 * rnd(Math.floor(deep * 4) * 61 + CAVE_BUMP[i]);
          d.plot(x, y, v * CAVE_LIT[i] * Math.min(1, q * 2.4 + 0.12));
        }
      }
      // lamps along the crown of the arch
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.9 + i / 3) % 1;
        const r = 2 + 34 * k * k * k;
        const lx = 64 + CAVE_X - ox;
        const ly = 14 + CAVE_Y - oy - r * 0.8;
        d.glow(lx, ly, 5 + r, 9);
        d.rect(lx - r * 0.2, ly, r * 0.4 + 1, 1 + r * 0.08, 15);
      }
      if (t < 0.62) {
        const bx = 64 + CAVE_X - ox;
        d.disc(bx, 24, lerp(7, 4, out) + 1, 0);
        steelBall(d, bx, 24 + Math.sin(t * 40) * 0.6, lerp(7, 4, out));
      }
      const u = t - 0.6;
      d.flash(u > 0 ? 15 * (1 - ramp(u, 0, 0.16)) : 0);
      if (u > 0) pit(d, 104, lerp(1, 0.3, ramp(u, 0.02, 0.16)));
      award(d, s, u - 0.04);
      d.shake(u, 3, 0.2);
    },
  },

  /** The video mode itself. */
  "cable-game": cableGame,

  /** What the three gusts came to: `marks` says which were held, and the rope
   * keeps a strand for each of them. */
  "cable-held": {
    durS: 1.9,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      let n = 0;
      for (const held of s.marks) if (held) n++;
      const all = n > 0 && n === s.marks.length;
      if (all) d.rays(21, 13, 14, t * 1.2, 8 * ramp(t, 0.1, 0.3), 16);
      d.streaks(t, 21, 24, 0.1, 260, 18, 7);
      // it goes on thrumming, and the hand with it, until the picture goes
      const hard = 1 + 1.6 * Math.exp(-t * 4);
      const bx = n ? 0.7 * hard * Math.sin(t * 47) : 0;
      const by = n ? 0.6 * hard * Math.sin(t * 61) : 0;
      if (n) {
        d.carve(art("hand-back"), 1 + bx, by);
        d.sprite(art("hand-back"), 1 + bx, by);
        hawser(d, t, 13 + by, n, hard, 0);
        d.sprite(art("hand-front"), 1 + bx, by);
        d.sparks(21, 8, t - 0.1, 30, 22, 80, 90, 0.6);
      } else {
        // torn out of the fingers: it runs on overhead, just out of their reach
        const lost = ramp(t, 0.1, 0.45);
        hawser(d, t, lerp(8, 2, ease.out(lost)), 3, 2.5, t * 26);
        const reach = lerp(0, 15, ease.in(lost)) - (lost < 1 ? 0 : 5 * Math.abs(Math.sin((t - 0.45) * 5)) * (1 - ramp(t, 0.9, 1.7)));
        d.carve(art("hand-open"), 2, reach);
        d.sprite(art("hand-open"), 2, reach);
      }
      dusk(d, 44, 57, 1 - 0.65 * ramp(t, 0.14, 0.28));
      if (all) for (let i = 0; i < 4; i++) d.sparks(60 + i * 18, 8, t - 0.5 - i * 0.2, 400 + i * 60, 22, 90, 60, 0.8);
      prize(d, s.caption, s.points, t - 0.2, 84, 86);
    },
  },

  /** The night is over: the lamps go out and the snow comes up to the sills. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const dark = ramp(t, 0.5, 1.5);
      d.stars(t, 3, 26, 0, 0, 8 - 5 * dark);
      aurora(d, t * 0.7, 6 * (1 - ramp(t, 0.2, 1.6)), 13, 2, 14);
      const hut = art("station");
      d.carve(hut, 2, 2);
      d.sprite(hut, 2, 2);
      // the windows, left to right, then the porch
      if (t > 0.55) d.rect(8, 18, 6, 4, 2);
      if (t > 0.85) d.rect(16, 18, 6, 4, 2);
      if (t > 1.15) d.rect(25, 18, 5, 7, 1);
      d.fade(1 - 0.45 * dark);
      if (t < 1.15) d.glow(20, 20, 26, 5 * (1 - dark));
      // the lamp on the mast is the last to give up
      if (t < 2.1 && Math.floor(t * 5) % 2) d.glow(20, 2, 9, 13);
      const deep = lerp(3, 14, ease.out(ramp(t, 0.1, 2.3)));
      for (let x = 0; x < 128; x++) {
        const y = 32 - deep * (x < 60 ? 1 : lerp(1, 0.4, (x - 60) / 68)) + 1.6 * Math.sin(x * 0.07 + 1) + 0.8 * Math.sin(x * 0.19);
        d.rect(x, y, 1, 32 - y, 5 - 2 * dark);
        d.plot(x, y, 12 - 4 * dark);
        d.plot(x, y + 1, 8 - 3 * dark);
      }
      snow(d, t, 5, 44, -9, 24, 11);
      d.fade(1 - 0.5 * ramp(t, 2, 2.5));
      prize(d, s.caption, s.points, t - 0.35, 83, 88);
    },
  },
};

/** The end of a mode: what it was called, and its total. */
function total(d: Dots, s: Shot, t: number): void {
  d.enter(s.sub, 64, 1, lineFor(s.sub), t, "fly", 0.012);
  const size = numberFor(s.points);
  const y = 13 + Math.floor((16 - size.font.h) / 2);
  d.sparks(64, 20, t - 0.43, 90, 34, 120, 60, 0.8);
  d.slam(s.points, 64, y, size, t - 0.3);
  d.shine(s.points, 64, y, size, ramp(t, 0.7, 1.15));
  d.shake(t - 0.43, 4);
}

const LINE_SIZES = [STYLE.bold, STYLE.small, STYLE.tiny];
const DEGREES = ["-40", "-30", "-20", "-10", "0", "10"];
/** How big a car looks, 0 to 1 of the way up to us: near things swell. */
function nearing(k: number): number {
  return 0.15 / (1 - 0.9 * (1 - (1 - k) * (1 - k)));
}
/** Which way each of the three ropes runs. */
const ROPES = [-1, 1, 0];
/** One factor does for all the doubled modes: see `update` in the rules. */
const ALL_SCORES = `ALL SCORES ×${rules.lastCar.scoreFactor}`;

const book: SceneBook = {
  scenes,
  /** The peak at night with the car creeping up to it. The aurora, the snow
   * and the other cars come out for their own modes. */
  ambient(d, t, art, mode) {
    if (mode === "AVALANCHE") {
      billows(d, art, t, 9, 1.15, 34);
      d.fade(0.27);
      return;
    }
    if (mode === "THE AURORA") {
      aurora(d, t * 0.8, 15, 21, 3, 20);
      d.fade(0.27);
      return;
    }
    d.sprite(art("peak"), 60, 5);
    d.sprite(art("post"), 99, 0);
    if (mode) {
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.11 + i / 3) % 1;
        carlet(d, art, lerp(-16, 144, k), 4 + i * 5 - k * 3, 6 * Math.sin(t * 1.4 + i * 2));
      }
    } else {
      const k = (t * 0.028 + 0.3) % 1.15;
      rope(d, 0, 20, 104, 3, 9);
      if (k < 1) carlet(d, art, lerp(-14, 98, k), lerp(22, 4, k), 5 * Math.sin(t * 1.1));
    }
    d.fade(0.25);
    snow(d, t, 5, 16, -5, 5, 4);
  },
  attract: [
    ["last-car-up", { caption: "LAST CAR UP", sub: ALL_SCORES, loopS: 2.4 }],
    ["launch", { caption: "THE LAUNCH", value: rules.launch.points, loopS: 2.2 }],
    ["avalanche", { caption: "AVALANCHE", sub: ALL_SCORES, loopS: 2.4 }],
    ["aurora", { caption: "THE AURORA", sub: ALL_SCORES, loopS: 2.6 }],
  ],
};
export default book;
