import type { PressureState } from "../../../game/sump";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, CLEAR, MAX, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor, type Dots, type Sprite,
} from "../Dots";
import { award, prize, steelBall } from "../shared";
import rules from "../../../../design/tables/sump/rules.json";

/**
 * The Sump on the display: brick, iron and a great deal of water. Sprites are
 * in design/dmd-scenes/sump.svg; water, wheels, cogs and pipes are worked out
 * here, because they never hold still.
 */

const TAU = Math.PI * 2;

// ─────────────── tables worked out once ───────────────

const SIN = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * TAU));
/** A quick sine, good enough for water. */
const wob = (a: number): number => SIN[Math.floor(a * 40.7437) & 255];

/** Distance and direction (in turns) of every dot in one quarter round a
 * point; the other three quarters are mirror images. */
const RAD = Float32Array.from({ length: 128 * 80 }, (_, i) => Math.hypot(i & 127, i >> 7));
const QUARTER = Float32Array.from({ length: 128 * 80 }, (_, i) => Math.atan2(i >> 7, i & 127) / TAU);
const turn = (dx: number, dy: number): number => {
  const i = Math.min(79, Math.abs(dy)) * 128 + Math.min(127, Math.abs(dx));
  const a = dx < 0 ? 0.5 - QUARTER[i] : QUARTER[i];
  return dy < 0 ? 1 - a : a;
};

// ─────────────── water ───────────────

/** The height of the surface at column x, for water whose mean is at y. */
const swell = (x: number, t: number, y: number, amp: number): number => y + amp * (wob(x * 0.085 + t * 2.7) + 0.55 * wob(x * 0.19 - t * 3.9));

/** Water from its surface to the foot of the panel: a line of foam, then
 * `top` down to `deep`, with light moving in it. */
function sea(d: Dots, t: number, y: number, amp: number, top: number, deep: number, foam = 14, run = 0): void {
  for (let x = 0; x < 128; x++) {
    const s = swell(x + run * 0.6, t, y, amp);
    for (let py = Math.max(0, Math.ceil(s)); py < 32; py++) {
      const k = py - s;
      if (k < 1) {
        d.plot(x, py, foam);
        continue;
      }
      const light = wob((x + run) * 0.15 + py * 1.05 - t * 2.1) * wob((x + run) * 0.047 - py * 0.62 + t * 1.3);
      d.plot(x, py, lerp(top, deep, Math.min(1, k / 16)) + (k < 2 ? foam * 0.3 : 0) + (light > 0.35 ? (light - 0.35) * top * 1.3 : 0));
    }
  }
}

/** How far each of 256 directions of a burst is torn out ahead of the rest:
 * broad tongues with thin splinters between them. */
const TORN = Float32Array.from({ length: 256 }, (_, i) => {
  const tongue = 0.5 + 0.28 * Math.sin((i / 256) * TAU * 7 + 1) + 0.22 * Math.sin((i / 256) * TAU * 17 + 4);
  return 0.5 + 0.5 * tongue * tongue + 0.42 * rnd(i + 600) ** 4;
});

/** A sheet of water bursting at the glass: `u` runs 0 to 1 from a point to the
 * whole panel. Bring `level` down from 15 once it has hit, and it tears into
 * rags and runs off. */
function burst(d: Dots, cx: number, cy: number, u: number, level: number, seed = 1): void {
  if (u <= 0 || level <= 0) return;
  const reach = 104 * u * u;
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const tear = 1.06 - level / 15;
  const out = Math.floor(reach * 0.5);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const dx = x - ox;
      const dy = (y - oy) * 2;
      const r = RAD[Math.min(79, Math.abs(dy)) * 128 + Math.min(127, Math.abs(dx))];
      const a = Math.floor(turn(dx, dy) * 256) + seed * 37;
      const edge = reach * TORN[a & 255];
      if (r > edge) {
        // drops that have left the sheet behind
        if (r < edge * 1.3 && TORN[(a * 7 + Math.floor(r * 0.5 - reach * 0.4) * 29) & 255] > 1.06) d.plot(x, y, level, MAX);
        continue;
      }
      // ropes run out along the way it flies, and tear apart across it
      const rope = TORN[(a * 3 + Math.floor((r - out) * 0.22) * 11) & 255] - 0.5;
      if (rope < tear * 0.95 - 0.06) continue;
      const q = r / edge;
      d.plot(x, y, q > 0.86 ? 15 : level * (0.34 + 0.3 * q * q + 0.55 * rope), level < 14 ? MAX : undefined);
    }
}

/** A fan of water thrown from one point, for as long as it is asked for:
 * angles `a0` to `a1`, drops flying at `v` and falling back. */
function plume(d: Dots, x: number, y: number, t: number, a0: number, a1: number, v: number, level: number, n = 26): void {
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, (i + rnd(i + 300)) / n);
    const k = t * (1.5 + rnd(i + 340) * 0.9) + rnd(i + 380);
    const age = (k - Math.floor(k)) * 0.62;
    const speed = v * (0.55 + 0.45 * rnd(i + 420 + (Math.floor(k) % 7) * 31));
    const was = Math.max(0, age - 0.05);
    const u = age / 0.62;
    const px = x + Math.cos(a) * speed * age;
    const py = y + Math.sin(a) * speed * age + 95 * age * age;
    d.line(x + Math.cos(a) * speed * was, y + Math.sin(a) * speed * was + 95 * was * was, px, py, level * (1 - u) * 0.5, level * (1 - u * 0.7));
    if (u < 0.45) d.disc(px, py, 1.7 * (1 - u * 2), level, MAX);
  }
}

/** The ball with the water's light on its underside. */
function wetBall(d: Dots, x: number, y: number, r: number): void {
  d.disc(x, y, r + 1.2, 0);
  steelBall(d, x, y, r);
  d.glow(x + r * 0.1, y + r * 0.45, r * 0.62, 7);
}

/** The breaker, its lip at x and its crest about 4 rows below y: light runs up
 * its face and spray blows off the top. */
function breaker(d: Dots, art: Shot["art"], x: number, y: number, t: number): void {
  const s = art("wave");
  d.sprite(s, x, y, t * 11);
  for (let i = 0; i < 9; i++) {
    const k = t * 1.7 + rnd(i + 11);
    const u = k - Math.floor(k);
    const foot = 33 + i * 6.5;
    const top = 5 + Math.max(0, i - 1) * 2.1;
    for (let j = 0; j < 6; j++) {
      const v = Math.min(1, u + j * 0.05);
      const q = 1 - v;
      // up the face, leaning into the lip
      const px = q * q * foot + 2 * q * v * (foot + 5) + v * v * (foot - 11);
      const py = q * q * 30 + 2 * q * v * 17 + v * v * top;
      d.plot(x + px, y + py, 7 + j * 1.5, MAX);
    }
  }
  for (let i = 0; i < 16; i++) {
    const k = t * (1.6 + rnd(i) * 1.2) + rnd(i + 30);
    const u = k - Math.floor(k);
    const from = 4 + rnd(i + Math.floor(k) * 7) * 34;
    d.disc(x + from + u * 30, y + 6 - u * 24 + u * u * 24, 1.3 * (1 - u), 15 * (1 - u * 0.7), MAX);
  }
}

/** Looking down on water going round an iron drain of radius `hole`. */
function whirlpool(d: Dots, cx: number, cy: number, t: number, hole: number, level: number): void {
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const dx = x - ox;
      const dy = (y - oy) * 2;
      const r = RAD[Math.min(79, Math.abs(dy)) * 128 + Math.min(127, Math.abs(dx))];
      if (r < hole) {
        // down the shaft: courses of brick, going dark
        const z = hole / Math.max(1, r);
        d.plot(x, y, (z * 2.2) % 1 < 0.25 ? 0 : Math.max(0, 4 - z * 1.6));
        continue;
      }
      if (r < hole + 3.5) {
        const lit = (-dx - dy) / (r * 1.42);
        d.plot(x, y, 8 + 6 * lit);
        continue;
      }
      const a = turn(dx, dy) * TAU;
      const twist = 120 / (r + 14);
      const arm = wob(a * 4 + twist * 4 - t * 12) + 0.75 * wob(a * 7 + twist * 8 - t * 17);
      const steep = r < hole + 16 ? (1 - (r - hole) / 16) * (dy < 0 ? -2 : 3) : 0;
      d.plot(x, y, level * (0.3 + 0.2 * arm) + steep + (arm > 1.1 ? 15 * (arm - 1.1) : 0));
    }
}

// ─────────────── brick and iron ───────────────

/** Running through a round brick culvert towards the light: `travel` counts
 * courses of brick gone by. `near` and `far` are how bright it is here and at
 * the end; water runs along the bottom when `wet`. */
function culvert(d: Dots, cx: number, cy: number, travel: number, near: number, far: number, wet = true): void {
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const dx = x - ox;
      const dy = y - oy;
      const r = RAD[Math.abs(dy) * 128 + Math.min(127, Math.abs(dx))];
      if (r < 5) {
        d.plot(x, y, far);
        continue;
      }
      const z = 84 / r + travel;
      const shade = lerp(far, near, Math.min(1, (r - 5) / 34));
      if (wet && dy > r * 0.55) {
        const w = wob(z * 5.5 + dx * 0.09) + wob(z * 3.1 - dx * 0.17);
        d.plot(x, y, shade * 0.75 + (w > 0.9 ? 6 : w * 1.5));
        continue;
      }
      const course = Math.floor(z);
      const a = turn(dx, dy) * 18 + (course & 1) * 0.5;
      const brick = Math.floor(a);
      const joint = r > 15 && (z - course < 0.2 || a - brick < 0.13);
      // far off there is no telling one brick from the next
      const rough = Math.min(1, Math.max(0, r - 13) / 9);
      d.plot(x, y, joint ? shade * 0.25 : shade * (1 - rough * 0.35 + 0.5 * rough * rnd(course * 19 + brick)));
    }
}

/** A run of arches going away down a tunnel, seen from the middle of the
 * water between x0 and x1. The lamp stands at `lamp`, the radius of the arch
 * it is under; `spread` is how many arches it lights each way. */
function arches(d: Dots, x0: number, x1: number, cx: number, cy: number, lamp: number, spread: number, level: number, t: number, shift = 0): void {
  const at = Math.log(Math.max(1, lamp));
  for (let y = 0; y < 32; y++)
    for (let x = x0; x < x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const wide = Math.abs(dx);
      const m = Math.max(1.2, dy < 0 ? Math.sqrt(dx * dx + dy * dy) : wide, dy * 1.5);
      const z = Math.log(m);
      const k = Math.max(0, 1 - Math.abs(z - at) / (spread * 0.42));
      const light = level * k * k + 0.7;
      if (dy * 1.5 >= m - 0.01) {
        // the water between the walls, with the lamp lying in it
        const run = wob(z * 15 + dx * 0.25 + t * 5);
        d.plot(x, y, light * (0.45 + 0.25 * run) + (k > 0.3 && wide < m * 0.22 ? 5 * k * (run > 0 ? 1 : 0.3) : 0));
        continue;
      }
      const step = z / 0.42 + shift;
      const rib = step - Math.floor(step);
      const stone = dy < 0 ? turn(Math.round(dx), Math.round(dy)) * 30 : (dy / m) * 5;
      const joint = m > 9 && stone - Math.floor(stone) < 0.16;
      d.plot(x, y, rib < 0.4 ? (joint ? light * 0.3 : light * (1.05 - rib)) : light * 0.3);
    }
}

/** Plain brickwork, dim, over the whole panel; `slip` is how many dots of it
 * have gone by, downwards. */
function brickwork(d: Dots, level: number, slip = 0): void {
  const gone = Math.floor(slip / 4);
  for (let i = -1; i < 8; i++) {
    const r = i - gone;
    for (let c = -1; c < 15; c++) d.rect(c * 9 + (r & 1) * 4.5, i * 4 + slip - gone * 4, 8, 3, level * (0.6 + 0.6 * rnd(r * 17 + c)));
  }
}

/** A round bar or pipe, lit from the top left. */
function bar(d: Dots, x0: number, y0: number, x1: number, y1: number, r: number, level: number): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  // one side of the bar faces the light more than the other
  const side = (-dy * -0.62 + dx * -0.7) / len;
  const bottom = Math.min(31, Math.ceil(Math.max(y0, y1) + r));
  const right = Math.min(127, Math.ceil(Math.max(x0, x1) + r));
  for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - r)); y <= bottom; y++)
    for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - r)); x <= right; x++) {
      const along = ((x - x0) * dx + (y - y0) * dy) / len;
      if (along < 0 || along > len) continue;
      const s = ((y - y0) * dx - (x - x0) * dy) / (len * r);
      if (s < -1 || s > 1) continue;
      d.plot(x, y, level * (0.14 + 0.86 * clamp01(s * side + Math.sqrt(1 - s * s) * 0.62)));
    }
}

/** A hand wheel seen square on: a round iron rim on six spokes. */
function handwheel(d: Dots, cx: number, cy: number, r: number, angle: number, level: number): void {
  const rim = r * 0.13 + 0.6;
  d.ring(cx, cy, r + rim + 1, rim * 2 + 2, 0);
  for (let i = 0; i < 6; i++) {
    const a = angle + (i * TAU) / 6;
    bar(d, cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.max(1, r * 0.085), level * 0.82);
  }
  const far = r + rim;
  const y1 = Math.min(31, Math.ceil(cy + far));
  const x1 = Math.min(127, Math.ceil(cx + far));
  for (let y = Math.max(0, Math.floor(cy - far)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - far)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const q = Math.sqrt(dx * dx + dy * dy);
      const s = (q - r) / rim;
      if (s < -1 || s > 1) continue;
      // the rim is a ring of round bar
      const lit = ((dx * -0.55 + dy * -0.62) / q) * s + Math.sqrt(1 - s * s) * 0.62;
      d.plot(x, y, level * (0.16 + 0.84 * clamp01(lit)));
    }
  d.disc(cx, cy, r * 0.27 + 0.8, 0);
  d.sphere(cx, cy, r * 0.27, level, -0.5, -0.6, 0.6, undefined, 0.2);
}

/** A cog of `teeth` teeth; `r` is to their roots. */
function cog(d: Dots, cx: number, cy: number, r: number, teeth: number, angle: number, level: number): void {
  const far = r + 3.4;
  const by = (angle / TAU) * teeth;
  const y1 = Math.min(31, Math.ceil(cy + far));
  const x1 = Math.min(127, Math.ceil(cx + far));
  for (let y = Math.max(0, Math.floor(cy - far)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - far)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > far) continue;
      const a = (Math.atan2(dy, dx) / TAU) * teeth - by;
      const tooth = 1 - Math.abs(a - Math.floor(a) - 0.5) * 2; // 0 in the gaps, 1 mid tooth
      const edge = r + 3.2 * clamp01((tooth - 0.3) * 4);
      if (q > edge) continue;
      const light = (dx * -0.6 + dy * -0.7) / (q || 1);
      let v = q > edge - 1.3 ? 9 + light * 6 : q > r * 0.74 ? 7.5 + light * 1.5 : q > r * 0.66 ? 4 - light * 3 : 5 - light;
      if (q < r * 0.3) v = q > r * 0.2 ? 10 + light * 5 : 1;
      d.plot(x, y, (v * level) / 15);
    }
}

/** The alarm beacon, 24 by 32 dots, its lamp turned to `phase`. */
function beacon(d: Dots, art: Shot["art"], x: number, y: number, phase: number, level: number, reach = 130): void {
  const face = Math.sin(phase); // 1 when it looks straight at us
  const aside = Math.cos(phase);
  const lx = x + 12 + aside * 3;
  const ly = y + 12;
  d.beam(lx, ly, aside > 0 ? 0 : Math.PI, 0.16 + 0.3 * (1 - Math.abs(aside)), reach * Math.abs(aside), level * (0.35 + 0.65 * Math.abs(aside)), 0, MAX);
  d.rect(x + 3, y + 5, 18, 17, 3 + level * 0.25 + 3 * Math.max(0, face));
  d.glow(lx, ly, 13, level * 0.9, ADD);
  d.disc(lx, ly, 3 + 2 * Math.max(0, face), 15, MAX);
  d.sprite(art("cage"), x, y);
  if (face > 0.55) d.glow(lx, ly, 44 * face, level * 0.75 * (face - 0.55) * 2.2, ADD);
}

/** Light running across whatever letters are already on the panel, for words
 * drawn at sizes `shine` does not know. */
function gleam(d: Dots, at: number, gain = 7): void {
  const { grid } = d;
  for (let y = 0, i = 0; y < 32; y++)
    for (let x = 0; x < 128; x++, i++) {
      if (grid[i] < 9) continue;
      const k = 1 - Math.abs(x + y * 0.5 - at) / 12;
      if (k > 0) grid[i] = Math.min(15, grid[i] + Math.round(gain * k));
    }
}

/** Take the light down behind words that have a picture under them, and leave
 * the picture alone beside them. The top line is `w1` dots wide and the one
 * from row 16 down is `w2`; `k` runs 0 to 1 as the light goes. */
function hush(d: Dots, cx: number, w1: number, w2: number, k: number, keep = 0.38): void {
  if (k <= 0) return;
  const { grid } = d;
  for (let y = 0, i = 0; y < 32; y++) {
    // the two widths run into one another, so no step shows
    const half = lerp(w1, w2, ramp(y, 13, 19)) / 2 + 2;
    for (let x = 0; x < 128; x++, i++) {
      if (grid[i] < 2) continue;
      const off = Math.abs(x + 0.5 - cx) - half;
      if (off < 9) grid[i] = Math.round(grid[i] * (1 - (1 - keep) * k * (off <= 0 ? 1 : 1 - off / 9)));
    }
  }
}

/** A caption in two halves, and a total as words: cut or made once and kept,
 * because scenes ask on every picture. */
const kept = { caption: "", first: "", second: "", points: -1, total: "" };
function halve(caption: string, at: number): void {
  if (kept.caption === caption) return;
  kept.caption = caption;
  kept.first = at > 0 ? caption.slice(0, at) : caption;
  kept.second = at > 0 ? caption.slice(at + 1) : "";
}
function totalText(points: number): string {
  if (kept.points !== points) {
    kept.points = points;
    kept.total = fmtScore(points);
  }
  return kept.total;
}

/** One blast from a safety valve, `age` seconds old: it shoots to the roof and
 * rolls away along it. */
function blowOff(d: Dots, x: number, y: number, age: number, seed: number, level: number, life = 1.1): void {
  if (age < 0 || age >= life) return;
  const u = age / life;
  for (let i = 0; i < 13; i++) {
    const own = rnd(seed + i);
    const up = clamp01((age - i * 0.016) * (4.5 + 3 * own));
    if (up <= 0) continue;
    const roll = ease.out(u) * (own - 0.42) * 62;
    d.disc(x + roll * up, lerp(y, 1 + 7 * rnd(seed + i + 40) * u, up), 1.2 + 6.5 * ease.out(u), level * (1 - u) * (0.55 + 0.45 * rnd(seed + i + 80)), MAX);
  }
  if (age < 0.3) d.limb(x, y, 0.5, x, lerp(y, -3, clamp01(age * 9)), 1.6, 15 * (1 - age / 0.3), MAX);
}

/** A jet of steam from (x, y) along `angle`, `t` seconds old. */
function steam(d: Dots, x: number, y: number, angle: number, t: number, level: number, reach = 30, n = 9): void {
  if (t < 0 || level <= 0) return;
  for (let i = 0; i < n; i++) {
    const k = t * 2.6 - i / n;
    if (k < 0) continue;
    const u = k - Math.floor(k);
    const side = (rnd(i + (Math.floor(k) % 9) * 9) - 0.5) * 10 * u;
    d.disc(x + Math.cos(angle) * u * reach - Math.sin(angle) * side, y + Math.sin(angle) * u * reach + Math.cos(angle) * side, 1.5 + u * 6, level * (1 - u) * (0.6 + 0.4 * rnd(i + 70)), MAX);
  }
}

// ─────────────── the video mode ───────────────

/** The dial is so big that its pivot is far below the panel. */
const PIVOT_X = 64;
const PIVOT_Y = 76;
const DIAL_R = 70;
/** The needle's whole swing, each way from upright. */
const SWING = 0.78;

/** A round gauge like the one in the test: `needle` and the safe band run 0 to
 * 1 over the scale, and `lit` is how bright its face burns. `hand` is -1 for
 * one that reads from right to left. */
function roundGauge(d: Dots, cx: number, cy: number, r: number, needle: number, lo: number, hi: number, lit: number, hand = 1): void {
  const far = r + 1.6;
  const y1 = Math.min(31, Math.ceil(cy + far));
  const x1 = Math.min(127, Math.ceil(cx + far));
  const band = Math.min(r * 0.7, r - 5.5);
  for (let y = Math.max(0, Math.floor(cy - far)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - far)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > far) continue;
      if (q > r + 0.5) d.plot(x, y, 0);
      else if (q > r - 1.6) d.plot(x, y, 4 + lit * 7 - (3.5 * (dx + dy)) / q);
      else if (q > r - 2.6) d.plot(x, y, 0);
      else if (q > band) {
        const u = Math.atan2(dx * hand, -dy) / (2 * DIAL_TURN) + 0.5;
        d.plot(x, y, u >= lo && u <= hi ? 11 + 4 * lit : u < 0 || u > 1 ? lit * 3 : 1 + lit * 5);
      } else d.plot(x, y, 1.4 + lit * (5 - (1.5 * (dx + dy)) / r));
    }
  const a = lerp(-DIAL_TURN, DIAL_TURN, needle) * hand;
  const tip = r - 2.5;
  d.limb(cx, cy, r * 0.17, cx + Math.sin(a) * tip, cy - Math.cos(a) * tip, 1.2, 0);
  d.limb(cx, cy, r * 0.07, cx + Math.sin(a) * tip, cy - Math.cos(a) * tip, 0.4, 9 + 6 * lit);
  d.disc(cx, cy, r * 0.13, 9 + 6 * lit);
}
/** Its needle's swing, each way from upright. */
const DIAL_TURN = 2.1;

const TALLY_X = [12, 37, 62];
/** The held gauges blow off in turn, this often. */
const VENT_S = 0.5;

/** All three are judged: they stand in a row on the main until the rules let
 * go. The held ones blow off one after another, the missed ones leak. */
function tally(d: Dots, g: PressureState, u: number): void {
  const n = Math.min(TALLY_X.length, g.results.length);
  let won = 0;
  for (let i = 0; i < n; i++) if (g.results[i]) won++;
  const cy = 16;
  const round = Math.max(2, won);
  const beat = (u - 0.72) / VENT_S;
  // steam goes up behind everything
  for (let i = 0, held = 0; i < n; i++) {
    if (!g.results[i]) continue;
    const k = beat - held++;
    if (k >= 0) blowOff(d, TALLY_X[i], 7, (k % round) * VENT_S, i * 130 + Math.floor(k / round) * 17, 11, VENT_S * round);
  }
  hush(d, 101, 48, 48, 1);
  // the main they stand on: the steam left in it is the time left
  const left = clamp01((g.ends - g.t) / (g.ends - g.judgedAt));
  d.rect(0, 28, 128, 4, 0);
  d.rect(0, 28, 128, 1, 8);
  d.rect(0, 31, 128, 1, 3);
  for (let x = 0; x < 128 * left; x++) {
    const run = wob(x * 0.45 - g.t * 16);
    d.rect(x, 29, 1, 2, 9 + 3 * run);
  }
  d.rect(128 * left - 2, 29, 2, 2, 15);
  for (let i = 0, held = 0; i < n; i++) {
    const at = i * 0.14;
    const k = ramp(u, at - 0.1, at + 0.14);
    const ok = g.results[i] === true;
    const age = ok ? beat - held++ : -1;
    if (k <= 0) continue;
    const pop = age >= 0 ? Math.exp(-(age % round) * 3.4) : 0;
    const x = TALLY_X[i] + (pop > 0.5 ? (Math.floor(u * 40) % 2) * 0.8 : 0);
    const y = lerp(52, cy, ease.out(k));
    d.rect(x - 2, y + 10, 5, 4, ok ? 10 : 5);
    d.rect(x - 1, y - 12, 3, 3, ok ? 12 : 5);
    // a missed one loses its pressure while we watch
    const stop = g.stops[i] * ease.out(ramp(u, at + 0.1, at + 0.4));
    const rest = ok ? stop + 0.02 * pop * wob(u * 70) : stop * (1 - ease.inOut(ramp(u, at + 0.7, at + 1.9)));
    roundGauge(d, x, y, 10.5, rest, g.greenLo, g.greenHi, ok ? 0.7 + 0.3 * pop : 0.12);
    if (!ok && u > at + 0.5) leak(d, x + 6, y + 7, u - at - 0.5, i);
    d.shake(u - at - 0.14, 1.6, 0.12);
  }
  const shown = won ? totalText(g.points) : "ALL LOST";
  const size = won ? numberFor(shown, 50) : STYLE.small;
  const y = 8 + Math.floor((13 - size.font.h) / 2);
  d.slam(shown, 101, y, size, u - 0.6);
  if (won && beat > 0) d.shine(shown, 101, y, size, (beat % 1) * 1.25);
  d.shake(u - 0.73, 2.5);
}

/** Water getting out of a cracked gauge, `t` seconds after it went. */
function leak(d: Dots, x: number, y: number, t: number, seed: number): void {
  for (let i = 0; i < 11; i++) {
    const k = t * (1.5 + rnd(seed * 50 + i) * 0.5) - i / 11;
    if (k < 0) continue;
    const age = (k - Math.floor(k)) * 0.5;
    const vx = 9 + 15 * rnd(seed * 50 + i + 20);
    const px = x + vx * age;
    const py = Math.min(27, y - 7 * age + 78 * age * age);
    d.line(px - vx * 0.045, py - 2, px, py, 5, 13);
  }
  // it spreads along the top of the main
  const wide = 9 * ramp(t, 0.2, 1.4);
  for (let q = -wide; q < wide; q++) d.plot(x + 4 + q, 27, 9 + 4 * wob(q * 0.9 + t * 14), MAX);
}

const SAFE_TOP = [STYLE.small, STYLE.tiny];

const pressureGame: SceneDef = {
  durS: 10,
  enter: "iris",
  fps: 60, // the player stops the needle by it
  draw(d, s) {
    const g = s.live as PressureState | undefined;
    if (!g) return;
    let judged = 0;
    while (judged < g.results.length && g.results[judged] !== null) judged++;
    const since = judged ? g.t - g.judgedAt : 9;
    if (judged === g.results.length && since > 0.55) {
      tally(d, g, since - 0.55);
      return;
    }
    // the rules' own test, on the rules' own needle
    const safe = g.needle >= g.greenLo && g.needle <= g.greenHi && judged < g.results.length;
    const brief = 1 - ease.inOut(ramp(g.t, g.start - 0.4, g.start - 0.05));
    const cy = PIVOT_Y + brief * 15;
    dialFace(d, g, cy, safe);
    // where the last one was stopped
    if (judged && since < 0.8) {
      const a = lerp(-SWING, SWING, g.stops[judged - 1]);
      const fade = 1 - since / 0.8;
      d.limb(PIVOT_X + Math.sin(a) * 30, cy - Math.cos(a) * 30, 1.2, PIVOT_X + Math.sin(a) * (DIAL_R - 2), cy - Math.cos(a) * (DIAL_R - 2), 1, 9 * fade, MAX);
      if (g.results[judged - 1]) d.ring(PIVOT_X + Math.sin(a) * DIAL_R, cy - Math.cos(a) * DIAL_R, since * 130, 2, 13 * (1 - since / 0.45), MAX);
    }
    // the needle: a black shadow, then a white blade
    const a = lerp(-SWING, SWING, g.needle);
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    d.limb(PIVOT_X + sin * 34, cy - cos * 34, 3.6, PIVOT_X + sin * (DIAL_R + 1), cy - cos * (DIAL_R + 1), 2, 0);
    d.limb(PIVOT_X + sin * 34, cy - cos * 34, 2.2, PIVOT_X + sin * DIAL_R, cy - cos * DIAL_R, 0.5, 15);
    // over the needle, whose tip never comes down as far as these letters
    if (brief < 0.5 && since < 0.6) {
      const held = g.results[judged - 1];
      d.slam(held ? "HELD" : "MISSED", 64, 17, held ? STYLE.title : STYLE.boldDim, since);
    }
    // three lamps, and the fuse of the one being judged
    d.rect(0, 0, 33, 9, 0);
    for (let i = 0; i < g.results.length; i++) {
      const x = 4 + i * 11;
      d.ring(x, 4, 4, 1, i === judged ? 9 + 4 * wob(s.t * 9) : 6);
      if (g.results[i]) d.disc(x, 4, 2.6, 15);
      else if (g.results[i] === false) d.line(x - 2, 6, x + 2, 2, 7);
    }
    const left = clamp01(g.left / g.every);
    d.rect(0, 30, 128, 2, 0);
    if (judged < g.results.length && brief === 0) d.rect(64 - 64 * left, 30, 128 * left, 2, left < 0.25 ? 14 : 8);
    if (safe) d.print("FLIP", 102, 0, HOT);
    if (judged && since < 0.16) d.flash((g.results[judged - 1] ? 11 : 0) * (1 - since / 0.16));
    if (judged && !g.results[judged - 1]) d.shake(since, 3, 0.2);
    if (brief > 0) {
      d.rect(0, 0, 128, 19 * brief + 1, 0);
      d.printC(s.caption, 64, Math.round(lerp(-12, 0, brief)), lineFor(s.caption));
      d.printC(s.sub, 64, Math.round(lerp(-10, 11, brief)), fit(s.sub, 126, SAFE_TOP));
      if (judged) d.slam("TOO SOON", 64, 20, STYLE.bold, since);
    }
  },
};
const HOT = { ...STYLE.bold, shade: 15 };

/** The face, its graduations and the safe band, all lit when it is time. */
function dialFace(d: Dots, g: PressureState, cy: number, safe: boolean): void {
  const lo = lerp(-SWING, SWING, g.greenLo);
  const hi = lerp(-SWING, SWING, g.greenHi);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const dx = x - PIVOT_X;
      const dy = cy - y;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > DIAL_R + 6) continue;
      const a = Math.atan2(dx, dy);
      if (q > DIAL_R + 4) d.plot(x, y, 9 - dx * 0.05);
      else if (q > DIAL_R + 3) d.plot(x, y, 2);
      else if (q > DIAL_R - 6) {
        // the scale: tenths cut dark through a grey band, and the safe part
        const inside = a >= lo && a <= hi;
        const tenth = ((a + SWING) / (2 * SWING)) * 10;
        const tick = Math.abs(tenth - Math.round(tenth)) < 0.07 && tenth > -0.1 && tenth < 10.1;
        if (Math.abs(a) > SWING + 0.02) d.plot(x, y, 1);
        else d.plot(x, y, inside ? (safe ? 15 : 11) : tick ? 0 : 4);
      } else d.plot(x, y, (safe ? 6 : 2.4) + (q - DIAL_R) * 0.05);
    }
}

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: the wave comes down the tunnel and leaves the name behind. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const front = lerp(146, -122, ramp(t, 0.85, 2));
      // the light at the far end is put out by whatever is coming
      const shut = ramp(t, 0.5, 0.9);
      if (front > -40) {
        arches(d, 0, 128, 78, 15, 2 + 26 * shut * shut, 5 - 3 * shut, 13 - 10 * ramp(t, 0.8, 1.1), t, t * 0.4);
        d.glow(78, 14, 16 * (1 - shut) + 0.1, 15);
      } else brickwork(d, 1.6);
      // the letters stand where the water has passed
      if (front < 118) {
        d.rect(Math.max(0, front + 44), 0, 128, 32, 0);
        if (front + 44 < 128) d.printZoom("SUMP", 73, 13.5, STYLE.title, 2);
        if (front + 44 > 0) for (let x = 24; x < Math.min(128, front + 44); x++) d.rect(x, 0, 1, 32, 1);
        gleam(d, lerp(20, 170, ramp(t, 2.4, 3)));
        gleam(d, lerp(20, 170, ramp(t, 3.3, 3.9)));
      }
      beacon(d, art, 0, 1, t * 5.5, 12 * ramp(t, 0.1, 0.4), front > -20 ? 130 : 26);
      if (front > -110) {
        sea(d, t * 2, 27, 1.2, 8, 4, 13, t * 60);
        breaker(d, art, front, 9, t);
        plume(d, front + 30, 14, t, -2.7, -0.5, 62, 14, 20);
        wetBall(d, front + 34, 7.5 + wob(t * 9), 7);
        d.shake(Math.max(0, t - 0.45) % 0.25, 0.7 + 1.6 * ramp(t, 0.45, 1.1));
      } else sea(d, t, 27.5 + 2 * Math.exp((1.95 - t) * 2.4) * wob(t * 8), 0.9, 5, 2, 9);
      if (t > 2.1 + SLAM_S) {
        // bolted over the shoulder of the S, as on the painted glass
        d.rect(23, 0, 25, 12, 0);
        d.rect(24, 0, 23, 11, 3);
        d.box(24, 0, 23, 11, 13);
      }
      d.slam("THE", 36, 2, PLAQUE, t - 2.1);
      d.shake(t - 2.23, 2);
      d.enter("PINBALL REVERIE", 73, 27, STYLE.tiny, t - 2.35, "type", 0.025);
    },
  },

  /** The sluice is down: the gate grinds up and the river comes through. */
  floodgate: {
    durS: 2,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.56;
      const u = (t - hit) / 0.28;
      if (u < 1) {
        // three heaves of the chain
        const lift = ease.out(ramp(t, 0.06, 0.16)) * 8 + ease.out(ramp(t, 0.22, 0.32)) * 9 + ease.out(ramp(t, 0.38, 0.48)) * 12;
        d.glow(64, 22, 44, 5 + 10 * ramp(t, 0, hit));
        sea(d, t * 2.4, lerp(27, 12, ramp(t, 0.1, hit)), 1.8, 10, 5, 15, t * 40);
        d.sprite(art("bars"), 35, -lift);
        d.sprite(art("wall"), 0, 0);
        for (let i = 0; i < 3; i++) d.sparks(64, 31, t - 0.08 - i * 0.16, i * 70, 18 + i * 8, 90 + i * 30, 90, 0.4);
        for (let i = 0; i < 3; i++) d.shake(t - 0.06 - i * 0.16, 2 + i, 0.13);
      }
      if (u > 0.9) torrent(d, t, 11 * ramp(u, 0.9, 1.3));
      burst(d, 64, 24, clamp01(u) + Math.max(0, u - 1) * 0.06, 15 * (1 - ramp(u, 1, 2.2)));
      hush(d, 64, 122, 88, ramp(t - hit, 0.34, 0.46));
      if (u > 1) churn(d, t, ramp(u, 1, 1.6));
      award(d, s, t - hit - 0.32);
    },
  },

  /** Three targets down, three jets out of the wall. */
  sluice: {
    durS: 1.4,
    enter: "push-right",
    draw(d, s) {
      const { t } = s;
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 2; x++) d.rect(x * 9 - (y % 2) * 4.5, y * 4, 8, 3, 3 + rnd(y * 3 + x) * 3);
      d.rect(13, 0, 3, 32, 8);
      d.rect(13, 0, 1, 32, 12);
      for (let i = 0; i < 3; i++) {
        const k = t - 0.06 - i * 0.13;
        const y = 2 + i * 10;
        d.rect(14, y, 4, 7, 0);
        if (k < 0) d.gradient(15, y, 4, 7, 15, 8);
        else {
          jet(d, 17, y + 3, k, t, i);
        }
      }
      sea(d, t * 1.6, 29 - 2 * ramp(t, 0.2, 0.7), 1, 6, 3, 12);
      for (let i = 0; i < 3; i++) if (t > 0.3 + i * 0.13) plume(d, 48 - i * 6, 28, t + i, -2.6, -0.5, 36, 15, 10);
      for (let i = 0; i < 3; i++) d.shake(t - 0.06 - i * 0.13, 1.6, 0.11);
      award(d, s, t - 0.36, 90, 74);
    },
  },

  /** The open gate takes the ball: round, and round, and down. */
  "sump-play": {
    durS: 2.3,
    enter: "iris-close",
    exit: "iris",
    draw(d, s) {
      const { t } = s;
      const gone = 0.68;
      const u = t - gone - 0.16;
      if (u < 0) {
        const k = ramp(t, 0, gone);
        const fall = ramp(t, gone, gone + 0.16);
        whirlpool(d, 64, 16, t * (1 + k * 0.6), 10 + 2 * k + 130 * fall * fall, 12);
        const a = 3.6 + t * t * 14 + t * 6;
        const r = lerp(54, 0, ease.in(k) * 0.55 + k * 0.45);
        const size = lerp(6.5, 4.5, k) * (1 - fall * 0.9);
        for (let i = 8; i > 0; i--) d.disc(64 + Math.cos(a - i * 0.09) * r, 16 + Math.sin(a - i * 0.09) * r * 0.46, size * (1 - i * 0.09), 14 - i * 1.3, MAX);
        wetBall(d, 64 + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.46, size);
        return;
      }
      // the chamber: a splash, the valves either side, the way in above
      brickwork(d, 3);
      d.beam(64, -16, Math.PI / 2, 0.55, 54, 11 - 5 * ramp(u, 0.05, 0.3), 1, MAX);
      for (let i = 0; i < 2; i++) handwheel(d, 7 + i * 113, 9, 9, 0.3 + 0.25 * Math.exp(-u * 2) * wob(u * 20 + i) + i, 11);
      sea(d, t * 1.5, 25 + 3 * Math.exp(-u * 3) * Math.cos(u * 16), 1.2 + 2 * Math.exp(-u * 3), 6, 3, 12);
      d.sparks(64, 25, u, 90, 40, 130, 130, 0.9);
      d.flash(13 * (1 - ramp(u, 0, 0.12)));
      // the points first: what to do next is what stays
      const then = s.points ? 0.8 : 0.2;
      const title = titleFor(s.caption, 100);
      d.slam(s.caption, 64, 2, title, u - 0.02);
      d.shine(s.caption, 64, 2, title, ramp(u, 0.3, 0.7));
      if (u < then) d.slam(s.points, 64, 17, STYLE.points, u - 0.2);
      else d.slam(s.sub, 64, 19, lineFor(s.sub), u - then);
      d.shine(s.sub, 64, 19, lineFor(s.sub), ramp(u, then + 0.2, then + 0.6));
      d.shake(u - 0.15, 4);
      d.shake(u - 0.33, 2);
      d.shake(u - then - SLAM_S, 2);
    },
  },

  /** A valve hit: the wheel spins off its thread. `marks` are the three. */
  valve: {
    durS: 1.25,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const spin = 7 * ease.out(ramp(t, 0, 0.95));
      const ease1 = 1 - 0.55 * ramp(t, 0.2, 0.9);
      steam(d, 22, 2, -0.1, t - 0.02, 11 * ease1, 70);
      steam(d, 22, 30, 0.1, t - 0.08, 11 * ease1, 64);
      handwheel(d, 12, 16, 18, spin, 15);
      d.glow(12, 16, 44, 14 * (1 - ramp(t, 0, 0.25)));
      d.sparks(30, 8, t - 0.04, 21, 16, 90, 90, 0.5);
      // the three cocks on the manifold: done, or still to do
      for (let i = 0; i < s.marks.length; i++) {
        const y = 5 + i * 11;
        d.disc(40, y, 5, 0);
        d.ring(40, y, 4.2, 1.2, s.marks[i] ? 12 : 7);
        if (s.marks[i]) d.disc(40, y, 2.4, 15 - 3 * wob(t * 8 + i));
      }
      d.shake(t, 3, 0.2);
      award(d, s, t - 0.08, 88, 80);
    },
  },

  /** All three valves: down the culvert, out into the light, and the river
   * comes out after us. The points first, then where to go. */
  "outflow-open": {
    durS: 2,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const out = 0.34;
      const u = t - out;
      if (u < 0) {
        culvert(d, 64 + 7 * wob(t * 2.6), 15 + 3 * wob(t * 3.3 + 1), t * t * 8 + t * 5, 12, 15);
        // rings of light run ahead of us, and the end of it opens
        for (let i = 0; i < 3; i++) {
          const k = t * 1.9 + i / 3;
          const q = k - Math.floor(k);
          d.ring(64, 15, 4 + q * q * 90, 1 + q * 4, 15 * (1 - q), MAX);
        }
        d.glow(64, 15, 100 * ramp(t, 0.18, out) ** 2, 22);
        d.shake(t % 0.25, 1, 0.25);
        return;
      }
      const from = ease.out(ramp(u, 0, 0.3));
      d.glow(64, 12, 30, 7);
      d.sprite(art("wall"), 0, 0);
      outpour(d, t, from);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      const title = titleFor(s.caption);
      const then = s.points ? 0.94 : 0.34;
      const line = lineFor(s.sub);
      hush(d, 64, 108, 74, ramp(u, 0.26, 0.38), 0.55);
      d.slam(s.caption, 64, 2, title, u - 0.18);
      d.shine(s.caption, 64, 2, title, ramp(u, 0.5, 0.9));
      if (u < then) d.slam(s.points, 64, 17, STYLE.points, u - 0.34);
      else d.slam(s.sub, 64, 19, line, u - then);
      d.shine(s.sub, 64, 19, line, ramp(u, then + 0.25, then + 0.7));
      d.shake(u - 0.18 - SLAM_S, 3);
      d.shake(u - then - SLAM_S, 2);
    },
  },

  /** The ride home: along the pipe and out of the end of it. */
  return: {
    durS: 1.8,
    enter: "push-right",
    draw(d, s) {
      const { t } = s;
      const out = 0.6;
      const u = t - out;
      if (u < 0.1) {
        const run = t * 60 + t * t * 260;
        pipeRide(d, t, run, u > -0.16 ? lerp(140, 52, ramp(u, -0.16, 0.06)) : 999);
        const y = 15.5 + 1.6 * wob(t * 19);
        for (let i = 0; i < 12; i++) {
          const k = (t * 5 + rnd(i)) % 1;
          d.line(52 - k * 62 - 9, y - 7 + rnd(i + 40) * 14, 52 - k * 62, y - 7 + rnd(i + 40) * 14, 2, 12 * (1 - k));
        }
        wetBall(d, 56, y, 9);
        return;
      }
      const k = u - 0.1;
      // and out of the pipe's mouth, straight at us
      d.rays(21, 15, 18, 0.3 + k * 0.5, 7 * (1 - ramp(k, 0.5, 1.2)) + 1, 12);
      outfall(d, 21, 15, t);
      wetBall(d, 21, 14 + 1.2 * wob(k * 9), lerp(4, 9.5, ease.out(ramp(k, 0, 0.3))) + 0.4 * wob(k * 14));
      d.flash(15 * (1 - ramp(k, 0, 0.13)));
      d.shake(k, 4, 0.3);
      award(d, s, k - 0.06, 86, 82);
    },
  },

  /** Too long in the chamber: the great pumps start up. */
  pumps: {
    durS: 1.6,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const phase = t * (2.2 + t * 2.4);
      const said = t - 0.5;
      pistons(d, art, phase, 15);
      if (said > -0.05) {
        // the middle one makes way for the words
        const open = 41 * ease.out(ramp(said, -0.05, 0.08));
        d.rect(64 - open, 0, open * 2, 32, 0);
        d.glow(64, 16, 50, 4);
      }
      halve(s.caption, s.caption.lastIndexOf(" ", s.caption.length - 4));
      const { first, second } = kept;
      const big = titleFor(second, 78);
      d.slam(first, 64, 3, lineFor(first, 78), said);
      d.slam(second, 64, 16, big, said - 0.17);
      d.shine(second, 64, 16, big, ramp(said, 0.5, 0.9));
      d.shake(said - 0.3, 3);
      // every blow is felt
      const land = (phase * 3 + 0.5) % 1;
      if (land < 0.18) d.shift(0, 1);
    },
  },

  /** And then the water: the words float up on it. */
  flooding: {
    durS: 1.7,
    enter: "wipe-left",
    draw(d, s) {
      const { t, art } = s;
      const rise = ease.inOut(ramp(t, 0.05, 0.85));
      const y = lerp(33, 14, rise) + 1.2 * wob(t * 7) * (1 - rise * 0.6);
      d.sprite(art("wall"), 0, 0);
      d.glow(64, 30, 34, 7 * (1 - rise));
      beacon(d, art, 52, -3, t * 12, 12, 90);
      d.rect(0, 0, 128, 14, 5 * rise, SUB);
      sea(d, t * 1.4, y, 1.4, 7, 2, 14);
      for (let i = 0; i < 12; i++) {
        const k = t * (0.9 + rnd(i) * 0.7) + rnd(i + 20);
        const u = k - Math.floor(k);
        const by = lerp(34, y + 2, u);
        d.ring(6 + i * 10.5 + wob(t * 5 + i) * 1.5, by, 0.8 + rnd(i + 60) * 1.4, 1, 9, MAX);
      }
      const title = titleFor(s.caption);
      const at = Math.min(y - title.font.h - 1, 30);
      d.printC(s.caption, 64, Math.round(Math.max(1, at)), title);
      if (t > 0.9) d.slam(s.sub, 64, 20, lineFor(s.sub), t - 0.9);
      d.shine(s.sub, 64, 20, lineFor(s.sub), ramp(t, 1.15, 1.55));
    },
  },

  /** S-U-M-P: the water climbs one mark up the board. `marks` are the levels
   * reached, `sub` the bonus multiplier. */
  level: {
    durS: 1.7,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n = i + 1;
      const u = t - 0.5;
      // we go up with the boat, so it is the wall and the board that move
      const at = lerp(n - 1, n, ease.back(ramp(t, 0.08, 0.5)));
      const y = 15;
      const amp = 1.1 + 3 * Math.exp(-t * 3);
      brickwork(d, 2.6, at * 22);
      d.glow(40, 2, 40, 5);
      sea(d, t * 1.3, y, amp, 7, 3, 14);
      const bx = 22;
      const by = swell(bx + 17, t * 1.3, y, amp) - 12 + Math.round((swell(bx + 28, t * 1.3, y, 2) - swell(bx + 6, t * 1.3, y, 2)) * 0.5) * 0.4;
      d.carve(art("boat"), bx, by);
      d.sprite(art("boat"), bx, by);
      d.glow(bx + 29, by + 3, 12, 7);
      // the level board: a number every 11 dots, and the one the water is at
      d.rect(0, 0, 19, 32, 0);
      d.gradient(1, 0, 17, 32, 13, 8);
      for (let i = 0; i <= 6; i++) {
        const my = Math.round(y + (at - i) * 11);
        if (my < -3 || my > 34) continue;
        d.rect(11, my, 7, 1, 0);
        d.rect(14, my + 4, 4, 1, 3);
        d.rect(14, my + 7, 4, 1, 3);
        if (i > 0 && i < DIGITS.length) d.print(DIGITS[i], 3, my - 3, BOARD);
      }
      if (u > 0) {
        const hot = 1 - ramp(u, 0, 0.5);
        d.box(0, y - 5, 12, 11, 15 - 15 * hot * (Math.floor(u * 16) % 2));
        d.rect(18, y - 1, 3, 3, 15);
        d.ring(18, y, u * 90, 2, 14 * (1 - ramp(u, 0, 0.4)), MAX);
      }
      const title = titleFor(s.caption, 66);
      d.enter(s.caption, 92, 2, title, t - 0.15, "drop", 0.03);
      if (u > 0) d.slam(s.sub, 92, 18, lineFor(s.sub, 66), u);
      d.shine(s.sub, 92, 18, lineFor(s.sub, 66), ramp(u, 0.3, 0.7));
      d.shake(u - SLAM_S, 3);
    },
  },

  /** The top of the board: nothing left to climb. */
  "high-mark": {
    durS: 1.8,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const rise = ease.in(ramp(t, 0, 0.5));
      const u = t - 0.5;
      const y = lerp(26, -6, rise);
      if (u < 0) {
        d.sprite(art("wall"), 0, 0);
        beacon(d, art, 6, -2, t * 11, 12);
      }
      sea(d, t * 1.5, y, 2.2, 9 - 5 * ramp(u, 0, 0.2), 3, 15);
      if (u > 0) {
        // under it now: the surface far above, light falling through it, and
        // everything that was air on its way up
        for (let i = 0; i < 6; i++) d.beam(6 + i * 25 + 6 * wob(t * 1.2 + i), -8, 1.75 + 0.14 * wob(t * 0.9 + i), 0.11, 50, 11, 1, ADD);
        for (let x = 0; x < 128; x++) {
          const ripple = wob(x * 0.14 + t * 5) + wob(x * 0.33 - t * 7);
          d.rect(x, 0, 1, 1.6 + ripple, 11 + 3 * ripple, MAX);
        }
        // the boat is still on top of it
        const keel = 101 + 5 * wob(t * 1.6);
        d.limb(keel - 15, -2 + wob(t * 4), 4, keel + 15, -2 - wob(t * 4), 4, 0);
        hush(d, 64, 98, 56, ramp(u, 0, 0.15), 0.42);
        for (let i = 0; i < 26; i++) {
          const k = t * (0.7 + rnd(i) * 0.8) + rnd(i + 20);
          const q = k - Math.floor(k);
          const r = 0.8 + 2.6 * rnd(i + 90) ** 2;
          // the big ones keep to the sides, clear of the words
          const x = r > 1.6 ? (i & 1 ? 2 + rnd(i + 70) * 12 : 126 - rnd(i + 70) * 12) : rnd(i + 70) * 128;
          d.ring(x + wob(t * 4 + i) * 2, 34 - q * 38, r, 1, r > 1.6 ? 12 : 7, MAX);
        }
        d.flash(15 * (1 - ramp(u, 0, 0.14)));
      } else {
        d.carve(art("boat"), 84, y - 12);
        d.sprite(art("boat"), 84, y - 12);
      }
      award(d, s, u - 0.06);
      d.shake(u, 4, 0.3);
    },
  },

  /** The kickback: the ball drops on the bars and the bars say no. We are
   * underneath, in the light that falls through. */
  grate: {
    durS: 1.4,
    enter: "push-down",
    exit: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.36;
      const u = t - hit;
      const ring = u > 0 ? Math.exp(-u * 7) * wob(u * 70) * 2.4 : 0;
      const k = t / hit;
      const by = u < 0 ? lerp(-34, 3, k * k) : 3 - 130 * u;
      const near = clamp01(1 - Math.abs(by - 3) / 30);
      const say = ramp(u, 0.1, 0.22);
      // the ball puts out the shafts of light beneath it
      for (let i = 0; i < 6; i++) {
        const x = 21 + i * 17.2;
        const lit = i === 2 || i === 3 ? 1 - near * 0.95 : 1 - near * 0.2;
        d.beam(x, -18 + ring, Math.PI / 2 - (x - 64) * 0.005, 0.12, 62, 13 * lit * (1 - 0.66 * say), 3, MAX, 26);
      }
      for (let i = 0; i < 24; i++) {
        const q = t * (0.25 + rnd(i) * 0.3) + rnd(i + 9);
        d.plot(14 + rnd(i + 30) * 100 + 3 * wob(t * 2 + i), 12 + (q - Math.floor(q)) * 22, 13 * rnd(i + 50), MAX);
      }
      d.sprite(art("grille"), 14, ring);
      if (by > -20) {
        // its shadow, with the bars between it and us
        const r = 7 + 5 * near;
        for (let y = 0; y < 11; y++)
          for (let x = 50; x < 79; x++) {
            const q = Math.sqrt((x - 64) ** 2 + (y - by) ** 2);
            if (q < r) d.plot(x, y + ring, q > r - 1.5 && y > by ? 6 : 1);
          }
      }
      d.glow(64, 8, 64, 15 * (1 - ramp(u, 0, 0.2)) * (u > 0 ? 1 : 0));
      d.sparks(64, 12, u, 33, 34, 130, 120, 0.8);
      d.shake(u, 4, 0.3);
      if (say > 0) {
        const title = titleFor(s.sub, 100);
        d.slam(s.sub, 64, 15, title, u - 0.14);
        d.shine(s.sub, 64, 15, title, ramp(u, 0.5, 0.9));
      }
    },
  },

  /** Skill shot: up in the sight glass with the ball, until the line comes
   * down to meet it and it stops dead. */
  reading: {
    durS: 1.5,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      const stop = 0.52;
      const u = t - stop;
      const mark = 16;
      const climb = 150 * (1 - ease.out(ramp(t, 0, stop)));
      const sink = u > 0 ? 1.6 * Math.exp(-u * 6) * Math.sin(u * 22) : 0;
      const hush = ramp(u, 0, 0.12);
      // the scale going by, and the one line that matters
      for (let i = 0; i < 9; i++) {
        const y = (((i * 5 + 1 - climb) % 45) + 45) % 45 - 6;
        const long = (Math.round((y + climb) / 5) & 1) * 5;
        d.rect(37, y, lerp(30 + long * 8, 3 + long, hush), 1, 6);
        d.rect(126 - long - lerp(20, 0, hush), y, 30, 1, 6 * (1 - hush));
      }
      const line = mark - climb;
      if (line > -4) {
        d.rect(36, line - 1, lerp(92, 9, hush), 3, u > 0 ? 15 : 11);
        d.glow(64, line, 40, 6 * (1 - hush));
      }
      // the tube, its water and its collars
      d.rect(3, 0, 32, 32, 0);
      bar(d, 19, -2, 19, 34, 14, 5);
      d.gradient(8, mark + sink + 3, 23, 30, 9, 4);
      for (let i = 0; i < 14; i++) {
        const k = (((rnd(i) * 40 - climb * 1.4 + t * 26) % 30) + 30) % 30;
        d.disc(10 + rnd(i + 9) * 19, 34 - k, 0.6 + rnd(i + 20), 12, mark + sink + 6 < 34 - k ? MAX : ADD);
      }
      wetBall(d, 19, mark + sink, 9.5);
      d.rect(5, 0, 1, 32, 13);
      d.rect(8, 0, 1, 32, 10, MAX);
      d.rect(32, 0, 1, 32, 8);
      if (u > 0) {
        d.glow(19, mark, 54, 14 * (1 - ramp(u, 0, 0.3)));
        d.ring(19, mark, u * 170, 3, 14 * (1 - ramp(u, 0, 0.5)), MAX);
        d.sparks(19, mark, u, 17, 24, 120, 20, 0.6);
      }
      d.shake(u, 2);
      award(d, s, u - 0.04, 86, 80);
    },
  },

  /** Pump house, first rung: the needle climbs into the red. */
  gauge: {
    durS: 1.5,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.34;
      const k = ease.in(ramp(t, 0.04, 0.34));
      const shiver = u > 0 ? 0.09 * Math.exp(-u * 1.2) * Math.sin(u * 62) + 0.07 * wob(u * 11) + 0.04 * wob(u * 37) : 0;
      const a = lerp(2.5, 6.25, k) + shiver;
      // it starts full face on its pipe, and is thrown aside when it tops out
      const cx = Math.round(lerp(64, 16, ease.out(ramp(u, 0, 0.14))));
      d.glow(cx, 16, 50, 4 + (u > 0 ? 9 * Math.exp(-u * 4) : 7 * k));
      const pipe = 1 - ramp(u, 0, 0.1);
      if (pipe > 0) {
        bar(d, -6, 16, cx - 18, 16, 6.5, 11 * pipe);
        bar(d, cx + 18, 16, 134, 16, 6.5, 11 * pipe);
        for (let i = 0; i < 4; i++) bar(d, cx + (i < 2 ? -1 : 1) * (28 + (i & 1) * 22), 7, cx + (i < 2 ? -1 : 1) * (28 + (i & 1) * 22), 25, 2, 15 * pipe);
      }
      d.sprite(art("dial"), cx - 22, -6);
      // its shadow on the enamel, then the needle
      d.limb(cx + 1, 18, 2, cx + 1 + Math.cos(a) * 15, 18 + Math.sin(a) * 15, 0.5, 7);
      d.limb(cx - Math.cos(a) * 5, 16 - Math.sin(a) * 5, 2, cx + Math.cos(a) * 15.5, 16 + Math.sin(a) * 15.5, 0.7, 0);
      d.disc(cx, 16, 3.2, 0);
      d.sphere(cx, 16, 2.6, 15, -0.5, -0.5, 0.6);
      if (u > 0) {
        steam(d, 36, 6, -0.3, u, 8 - 3 * ramp(u, 0.5, 1), 40);
        d.sparks(33, 14, u, 51, 18, 100, 60, 0.6);
      }
      d.shake(u, 3);
      award(d, s, u, 84, 86);
    },
  },

  /** Second rung: two dry cogs, one drop of oil. */
  grease: {
    durS: 1.6,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const drop = 0.46;
      const u = t - drop;
      // stuck, a jerk at a time, until the oil gets there
      const jerk = Math.floor(Math.min(t, drop) * 9) * 0.05 + 0.03 * Math.abs(wob(t * 60));
      const a = u < 0 ? jerk : jerk + u * 3.4 * ramp(u, 0, 0.5) + u * 0.6;
      cog(d, 106, 14, 17.5, 17, a, 15);
      cog(d, 79.5, 27, 8.2, 8, -a * (17 / 8) - 0.1, 15);
      const hx = 90;
      const hy = 21;
      if (u < 0) {
        d.sparks(hx, hy, ((t * 9) % 1) * 0.12, Math.floor(t * 9) * 30, 9, 80, 60, 0.25);
        d.shake(((t * 9) % 1) / 9, 1, 0.06);
      }
      // the can swings in, tips, lets one drop go and is off
      const gone = ramp(t, 0.48, 0.62);
      if (gone < 1) d.stamp(art("can"), lerp(56, 73, ease.out(ramp(t, 0, 0.18))), lerp(8, 4, ramp(t, 0, 0.18)) - 34 * gone * gone, 1, lerp(0.1, 0.98, ease.inOut(ramp(t, 0.1, 0.28))) - 0.5 * gone);
      if (t > 0.24 && u < 0) d.limb(hx - 1, 11, 0.5, hx - 1, lerp(11, hy, ramp(t, 0.32, drop) ** 2), lerp(0.8, 1.9, ramp(t, 0.24, 0.34)), 15);
      d.glow(hx, hy, 36, 14 * (1 - ramp(u, 0, 0.3)) * (u > 0 ? 1 : 0));
      d.sparks(hx, hy, u, 61, 20, 90, 110, 0.6);
      // and the light runs round them
      if (u > 0)
        for (let i = 0; i < 3; i++) d.glow(106 + 16 * Math.cos(u * 5 + i * 2.1), 14 + 16 * Math.sin(u * 5 + i * 2.1), 8, 7);
      award(d, s, t - 0.42, 34, 66);
    },
  },

  /** Third rung: the great impeller is out on the bench. In it goes, the
   * casing drops over it, the bolts go home and it runs. */
  overhaul: {
    durS: 1.9,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const shut = 0.5;
      const u = t - shut;
      const k = ease.inOut(ramp(t, 0.22, shut - 0.04));
      const runs = Math.max(0, u - 0.2);
      // alive once it runs: it shivers on its bed
      const cx = lerp(64, 23, k) + (runs > 0 ? (Math.floor(t * 30) % 2) * 0.6 : 0);
      const turnBy = 0.9 * t + runs * runs * 18 + runs * 9;
      d.glow(cx, 16, 62, 5 + 9 * (1 - ramp(u, 0, 0.3)) * (u > 0 ? 1 : 0.2));
      if (u > 0) {
        // the mains: in from the left, and up and away behind the words
        bar(d, -6, 20, cx - 15, 20, 5, 10);
        bar(d, cx + 14, 4, 134, 4, 4, 6);
        for (let i = 0; i < 4; i++) {
          const q = (t * 1.6 + i / 4) % 1;
          if (runs > 0) d.glow(cx + 16 + q * 100, 4, 9, 7 * (1 - q));
        }
      }
      const fall = lerp(-20, 16, ramp(t, shut - 0.14, shut) ** 2);
      if (u > 0) d.disc(cx, 16, 16.5, 0);
      impeller(d, cx, 16, lerp(47, 11, k), turnBy, 15);
      ringOnly(d, art("casing"), cx, fall);
      if (u > 0) {
        for (let i = 0; i < 4; i++) {
          // four bolts, run home one after another
          const at = u - 0.02 - i * 0.055;
          const a = 0.79 + i * 1.57;
          if (at > 0) d.glow(cx + 13 * Math.cos(a), 16 + 13 * Math.sin(a), 9, 15 * (1 - ramp(at, 0, 0.16)));
          d.sparks(cx + 13 * Math.cos(a), 16 + 13 * Math.sin(a), at, 80 + i * 40, 7, 70, 80, 0.3);
        }
        if (runs > 0) d.ring(cx, 16, 12 + 9 * ((t * 3.2) % 1), 1.5, 8 * (1 - ((t * 3.2) % 1)), MAX);
      }
      hush(d, 86, 70, 70, ramp(u, 0, 0.1), 0.45);
      d.sparks(cx, 16, u, 31, 26, 130, 80, 0.5);
      d.shake(u, 4, 0.25);
      award(d, s, u - 0.1, 86, 80);
    },
  },

  /** Top rung: a wheel bigger than the panel. `sub` is what it lights. */
  "master-valve": {
    durS: 2.2,
    enter: "iris-close",
    draw(d, s) {
      const { t } = s;
      const give = 0.55;
      const u = t - give;
      // it groans against the rust, then goes
      const a = 0.3 + 0.16 * ramp(t, 0.05, give) + 0.02 * wob(t * 90) * ramp(t, 0.1, 0.3) * (u < 0 ? 1 : 0) + (u > 0 ? u * 1.5 + 0.7 * ease.out(ramp(u, 0, 0.4)) : 0);
      const dim = ramp(u, 0.1, 0.25);
      d.rays(64, 16, 9, -a * 1.4, (u > 0 ? 12 : 3) * (1 - dim * 0.6), 6);
      d.glow(64, 16, 70, 12 * (1 - ramp(u, 0, 0.4)) * (u > 0 ? 1 : 0));
      handwheel(d, 64, 16, 43, a, 15);
      hush(d, 64, 84, 66, dim);
      d.sparks(64, 16, u, 200, 40, 170, 50, 0.8);
      if (u < 0) d.shake((t * 7) % 1 * 0.14, 1.6 * ramp(t, 0.1, 0.5), 0.14);
      d.shake(u, 5, 0.3);
      const late = t - 1.56;
      if (late > 0 && s.sub) {
        const title = titleFor(s.sub);
        d.slam(s.sub, 64, 9, title, late);
        d.shine(s.sub, 64, 9, title, ramp(late, 0.2, 0.55));
      } else prize(d, s.caption, s.points, u - 0.1);
    },
  },

  /** A valve given away for the next time down. */
  "valve-spotted": {
    durS: 1,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const k = ease.out(ramp(t, 0, 0.3));
      d.glow(18, 16, 60, 13 * ramp(t, 0.2, 0.3) * (1 - ramp(t, 0.3, 0.7)) + 2);
      d.sparks(30, 14, t - 0.28, 140, 18, 110, 80, 0.5);
      handwheel(d, lerp(-20, 15, k), 15.5, 18, lerp(-3.4, 0.2, k) + 0.1 * Math.exp(-t * 5) * wob(t * 30), 15);
      halve(s.caption, s.caption.indexOf(" "));
      d.slam(kept.first, 84, 2, STYLE.title, t - 0.12);
      d.slam(kept.second, 84, 17, STYLE.title, t - 0.27);
      d.shine(kept.second, 84, 17, STYLE.title, ramp(t, 0.5, 0.9));
      d.shake(t - 0.4, 3);
    },
  },

  /** Everything is ready: both alarms are turning. */
  "high-water-lit": {
    durS: 1.8,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      beacon(d, art, 2, -2, t * 8, 14, 124);
      beacon(d, art, 102, -2, Math.PI - t * 8, 14, 124);
      d.rect(0, 23, 128, 9, 0);
      halve(s.caption, s.caption.lastIndexOf(" IS "));
      const { first, second } = kept;
      const title = titleFor(first, 74);
      d.slam(first, 64, title.font.h > 9 ? 1 : 3, title, t - 0.05);
      if (second) d.slam(second, 64, 13, Math.floor(t * 6) % 3 ? STYLE.bold : STYLE.boldDim, t - 0.22);
      d.enter(s.sub, 64, 24, fit(s.sub, 126, SAFE_TOP), t - 0.45, "rise", 0.012);
      d.shake(t - 0.18, 3);
    },
  },

  /** HIGH WATER: the gate has gone and there is the ball, on top of it all. */
  "high-water": {
    durS: 2.5,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const smash = 0.62;
      const u = t - smash;
      if (u < 0) {
        // something very large is leaning on the gate
        const bulge = ramp(t, 0.1, smash);
        d.glow(64, 24, 50, 4 + 11 * bulge);
        sea(d, t * 3, lerp(28, 6, ease.in(bulge)), 2, 11, 5, 15, t * 60);
        d.stamp(art("bars"), 64 + (rnd(Math.floor(t * 40)) - 0.5) * 3 * bulge, 15, 1 + 0.16 * bulge * bulge, 0.05 * wob(t * 40) * bulge);
        d.sprite(art("wall"), 0, 0);
        d.shake(t % 0.1, 1 + 4 * bulge, 0.2);
        for (let i = 0; i < 4; i++) d.sparks(40 + i * 16, 4 + (i % 2) * 20, t - 0.2 - i * 0.1, i * 50, 10, 90, 100, 0.4);
        return;
      }
      const words = u - 0.85;
      const x = lerp(112, -4, ease.out(ramp(u, 0, 0.75))) - 12 * ramp(u, 0.75, 1.9);
      const dim = ramp(words, -0.1, 0.05);
      // what is left of the gate, and the light behind it
      d.glow(70, 20, 60, 12);
      d.sprite(art("wall"), 0, 0);
      sea(d, t * 1.8, 21 - 5 * ramp(u, 0, 0.5), 2.4, 9, 4, 14, -t * 70);
      breaker(d, art, x, 9, t);
      plume(d, x + 34, 15, t, -2.9, -0.2, 78, 15, 30);
      wetBall(d, x + 36, 8 + 1.2 * wob(t * 7), 7.8);
      burst(d, 64, 20, 0.7 + u * 3, 15 * (1 - ramp(u, 0, 0.3)), 4);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      // the bars go past our heads
      if (u < 0.3)
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.3;
          const far = 8 + 330 * u;
          const spin = a + 1.2 + (i - 2.5) * 5 * u;
          const long = 8 + 26 * u;
          const bx = 64 + Math.cos(a) * far * 1.3;
          const by = 16 + Math.sin(a) * far * 0.6;
          bar(d, bx - Math.cos(spin) * long, by - Math.sin(spin) * long, bx + Math.cos(spin) * long, by + Math.sin(spin) * long, 1.6 + 7 * u, 14);
        }
      hush(d, 64, 86, 84, dim);
      d.shake(u, 6, 0.5);
      const title = titleFor(s.caption);
      d.slam(s.caption, 64, 3, title, words);
      d.shine(s.caption, 64, 3, title, ramp(words, 0.35, 0.8));
      d.slam(s.sub, 64, 20, lineFor(s.sub), words - 0.25);
      d.shake(words - 0.13, 4);
    },
  },

  /** The pumps win: the water goes down, then what it was all worth. */
  "pumps-win": {
    durS: 2.8,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      if (t < 1.25) {
        pistons(d, art, t * 3.4, 12);
        d.rect(0, 0, 128, 32, 5, SUB);
        // it goes, and takes the boat down with it
        const y = lerp(-3, 31, ease.inOut(ramp(t, 0.1, 1.15)));
        sea(d, t, y, 1.8, 9, 4, 15);
        const sit = ramp(t, 0.95, 1.15);
        d.stamp(art("boat"), 104, Math.min(25, swell(104, t, y, 1.8) - 5), 1, 0.1 * wob(t * 6) * (1 - sit) + 0.16 * sit);
        const title = titleFor(s.caption);
        d.slam(s.caption, 64, 9, title, t - 0.12);
        d.shine(s.caption, 64, 9, title, ramp(t, 0.5, 1));
        d.shake(t - 0.25, 3);
        return;
      }
      const u = t - 1.25;
      // the chamber stands empty, with the daylight down in it, and the two
      // that did it take a few more strokes to stop
      brickwork(d, 3);
      d.beam(64, -16, Math.PI / 2, 0.75, 60, 8 + 7 * (1 - ramp(u, 0, 0.3)), 1, MAX);
      for (let i = 0; i < 9; i++) {
        const k = (u * 1.3 + rnd(i + 60)) % 1;
        d.line(20 + i * 11, 34 * k * k - 3, 20 + i * 11, 34 * k * k, 2, 11);
      }
      for (let i = 0; i < 2; i++) piston(d, art, 64 + (i * 2 - 1) * 69, 0.1 + i * 0.5 + 2.6 * (1 - Math.exp(-u * 1.1)), 15);
      for (let x = 20; x < 108; x++) if (wob(x * 0.21 + u * 2) + wob(x * 0.07 - u * 1.3) > 0.5) d.rect(x, 31, 1, 1, 9 + 4 * wob(x + u * 9));
      d.flash(11 * (1 - ramp(u, 0, 0.2)));
      d.enter(s.sub, 64, 2, lineFor(s.sub), u, "fly", 0.012);
      const size = numberFor(s.points);
      d.sparks(64, 22, u - 0.48, 90, 34, 120, 70, 0.8);
      d.slam(s.points, 64, 14, size, u - 0.35);
      d.shine(s.points, 64, 14, size, ramp(u, 0.75, 1.25));
      d.shake(u - 0.48, 4);
    },
  },

  /** The video mode itself. */
  "pressure-game": pressureGame,

  /** What the three gauges came to. `marks` says which were safe. */
  gauges: {
    durS: 1.7,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const { greenLo, greenHi } = rules.pressureTest;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n++;
      const all = n > 0 && n === s.marks.length;
      if (!all) {
        // the glass has gone, and the pressure with it
        const a = (greenHi + 0.06) * (1 - ease.bounce(ramp(t, 0.1, 0.8)));
        steam(d, 24, 4, -0.5, t, 9 * (1 - ramp(t, 0.6, 1.5)), 46);
        roundGauge(d, 10, 16, 19, a, greenLo, greenHi, 0.95 - 0.35 * ramp(t, 0.1, 0.9));
        for (let i = 0; i < 7; i++) {
          const b = i * 0.9 + 0.5 + 0.3 * rnd(i + 5);
          const r = (9 + 9 * rnd(i + 12)) * ease.out(ramp(t, 0, 0.16));
          const bend = b + 0.5 * (rnd(i + 30) - 0.5);
          d.line(18, 21, 18 + Math.cos(bend) * r, 21 + Math.sin(bend) * r, 0, 0, 0);
        }
        d.disc(18, 21, 2.2, 0);
        plume(d, 18, 21, t, -0.95, 0.3, 62, 15, 26);
        sea(d, t, 30.5 - 1.5 * ramp(t, 0.2, 1.2), 0.5, 6, 3, 11);
        award(d, s, t - 0.05, 83, 88);
        return;
      }
      // three needles home, one after another, then room is made for the words
      const say = 0.46;
      const aside = ease.inOut(ramp(t, say - 0.12, say + 0.02));
      const beat = (t - say) / 0.3;
      // both ends blow off across the panel, behind the words
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) steam(d, i ? 113 : 15, 5 + j * 21, (i ? Math.PI : 0) + (i ? -1 : 1) * (j ? -0.12 : 0.12), t - say + 0.1 - j * 0.1, 15, 46, 14);
      if (aside > 0) hush(d, 64, 94, 66, aside, 0.42);
      d.marquee(t, 13 * aside);
      for (let i = 2; i >= 0; i--) {
        const land = t - 0.05 - i * 0.12;
        const k = i === 1 ? 1 - aside : 1;
        const pop = land > 0 ? Math.exp(-land * 7) : 0;
        const again = beat > 0 ? Math.exp(-((beat + i * 0.5) % 2) * 1.6) : 0;
        const at = (greenLo + greenHi) / 2;
        if (k > 0) roundGauge(d, 21.5 + i * 42.5 + (i - 1) * 24 * aside, 16, 18.5 * k, lerp(0.05, at, ease.out(ramp(land, -0.1, 0))) + 0.03 * again * wob(t * 60), greenLo, greenHi, 0.72 + 0.28 * Math.max(pop, again), i === 2 ? -1 : 1);
        if (aside < 1) d.sparks(21.5 + i * 42.5 + 12, 10, land, i * 60, 14, 90, 50, 0.4);
        d.shake(land, 3, 0.11);
      }
      award(d, s, t - say, 64, 96);
    },
  },

  /** A lap of the outflow culvert: the ball planes along the top of the water
   * and throws a great tail of it up behind. */
  outflow: {
    durS: 1.43,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      // arches go by in the wall behind, lamps between them
      const run = t * 150;
      for (let i = 0; i < 5; i++) {
        const x = 150 - ((run * 0.55 + i * 38) % 190);
        d.rect(x - 15, 0, 30, 15, 2);
        d.disc(x, 12, 12, 0);
        d.ring(x, 12, 13.5, 2, 6);
        d.glow(x + 19, 3, 9, 8);
      }
      hush(d, 90, 76, 60, 1, 0.5);
      const bx = lerp(-8, 35, ease.out(ramp(t, 0, 0.22)));
      const y = 17 + 1.3 * wob(t * 11);
      sea(d, t * 2, 23, 1, 7, 3, 11, run);
      roosterTail(d, t, bx - 3, 24);
      // and a little bow wave, to push against
      plume(d, bx + 6, 24, t, -1, -0.15, 46, 14, 12);
      wetBall(d, bx, y, 8.5);
      for (let i = 0; i < 5; i++) d.line(bx - 7, 23 + i * 0.5, bx + 9 + 3 * wob(t * 20 + i * 2), 24 + i, 15, 8);
      award(d, s, t - 0.1, 90, 74);
    },
  },

  /** Last man out: he wades home along the wall, and his lamp burns down. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const walk = t * 24;
      const pace = Math.floor(t * 7);
      const bob = pace & 1 ? 0 : 1;
      const lx = 41;
      const ly = 16 + bob;
      const flame = (1 - 0.45 * ramp(t, 1.7, 2.5)) * (1 + 0.08 * wob(t * 23) + 0.05 * wob(t * 41));
      // the wall, lit by nothing but the lamp
      for (let row = 0; row < 7; row++) {
        const slip = walk + (row & 1) * 4.5;
        const first = Math.floor(slip / 9);
        for (let c = first; c < first + 9; c++) {
          const x = c * 9 - slip;
          const near = Math.max(0, 1 - Math.hypot(x + 4 - lx + 6, (row * 4 + 1.5 - ly) * 1.1) / (46 * flame));
          const v = near * (6.5 + 3.5 * rnd((c % 31) * 7 + row));
          d.rect(x - 1, row * 4, 9, 4, v * 0.42);
          d.rect(x, row * 4, 8, 3, v * 0.85);
          d.rect(x, row * 4, 8, 1, v * 1.1);
        }
      }
      // the water he is standing in, with the lamp in it
      for (let y = 26; y < 32; y++)
        for (let x = 0; x < 84; x++) {
          const off = Math.abs(x - lx) + (y - 26) * 1.5;
          const run = wob(x * 0.5 + y * 2.3 + walk * 0.4) + 0.6 * wob(x * 0.23 - y * 1.1 + t * 5);
          d.plot(x, y, flame * (off < 5 + 2.5 * run ? 14 - (y - 26) : Math.max(0, 5.5 - off * 0.09) * (0.7 + 0.4 * run)));
        }
      // a little mist behind him, to stand out against
      d.glow(27, 13, 27, 8 * flame);
      d.sprite(art("man"), 15, bob, pace);
      d.glow(lx, ly + 1, 4, 9 * flame);
      for (let i = 0; i < 2; i++) d.ring(27 - i * 5, 27, 2 + ((t * 7 + i * 0.5) % 1) * 6, 1, 8 * (1 - ((t * 7 + i * 0.5) % 1)) * flame, MAX);
      // buttresses go by between him and us
      const post = 90 - ((walk * 3.1 + 30) % 190);
      d.rect(post, 0, 5, 32, 0);
      d.rect(post - 1, 0, 1, 32, 8 * Math.max(0, 1 - Math.abs(post - lx) / 40) * flame);
      for (let x = 50; x < 84; x++) d.rect(x, 0, 1, 32, (x - 50) * 0.45, SUB);
      prize(d, s.caption, s.points, t - 0.35, 92, 72);
    },
  },
};

const PLAQUE = { ...STYLE.small, shade: 15 };
const DIGITS = ["0", "1", "2", "3", "4", "5"];
const BOARD = { ...STYLE.small, shade: 0, halo: 0 };

/** The river coming straight down the panel: for behind words. */
function torrent(d: Dots, t: number, level: number): void {
  for (let x = 0; x < 128; x++) {
    const bend = 1.5 * wob(x * 0.13 + t * 2);
    const own = rnd(x + 500);
    for (let y = 0; y < 32; y++) {
      const v = 0.5 + 0.5 * wob(y * (0.16 + own * 0.1) + bend - t * (15 + own * 9) + own * 40);
      d.plot(x, y, level * v * (0.45 + 0.55 * own), MAX);
    }
  }
}

/** A river out of the arch and straight at us, as wide as the panel by the
 * time it gets here. `from` runs 0 to 1 as it first arrives. */
function outpour(d: Dots, t: number, from: number): void {
  const reach = 11 + 24 * from;
  for (let y = 11; y < 32 && y < reach; y++) {
    const near = (y - 9) / 22; // 0 at the arch, 1 at our feet
    const half = 24 + 62 * near * near + 1.5 * wob(y * 0.8 + t * 9);
    for (let x = Math.max(0, Math.ceil(64 - half)); x <= 64 + half && x < 128; x++) {
      const side = (x - 64) / half;
      // ropes that keep their place across the stream, running at us
      const rope = Math.floor((side + 1) * 15 + 0.5 * wob(y * 0.5 - t * 7));
      const own = rnd(rope + 900);
      const run = wob(own * 40 + 7 / near - t * (-13 - own * 7));
      const edge = Math.abs(side) > 0.93 || y > reach - 2;
      d.plot(x, y, edge ? 13 + 2 * run : 4 + 4 * near + 3.5 * run + (run > 0.72 ? 6 * own : 0));
    }
  }
}

/** Where that water lands: a bank of foam along the foot of the panel, high
 * at the sides and low under the words. */
function churn(d: Dots, t: number, k: number): void {
  for (let x = 0; x < 128; x++) {
    const side = Math.abs(x - 63.5) / 64;
    const top = 32 - k * (1.3 + 10 * side ** 4 + 1.3 * wob(x * 0.3 + t * 9) * side + 1.1 * wob(x * 0.71 - t * 13));
    for (let y = Math.max(0, Math.ceil(top)); y < 32; y++) d.plot(x, y, y - top < 1 ? 14 : 8 + 4 * wob(x * 0.9 + y * 1.7 - t * 15), MAX);
  }
}

/** The fan of water a fast ball throws up behind it, from (x, y) back over the
 * edge of the panel: ropes thrown from one point, white at their torn ends. */
function roosterTail(d: Dots, t: number, x: number, y: number): void {
  for (let i = 0; i < 24; i++) {
    const a = lerp(-2.95, -1.72, i / 23) + 0.03 * wob(t * 13 + i * 2.1);
    // the steep ones go up hard, the flat ones are long and low
    const v = lerp(104, 92, i / 23) * (0.82 + 0.18 * wob(t * 17 + i * 3.7));
    const vx = Math.cos(a) * v;
    const vy = Math.sin(a) * v;
    const age = 0.3 + 0.2 * rnd(i + 410);
    let px = x;
    let py = y;
    for (let j = 1; j <= 7; j++) {
      const k = (j / 7) * age;
      const nx = x + vx * k;
      const ny = y + vy * k + 95 * k * k;
      // light runs out along each rope
      const run = 2.5 * wob(j * 1.9 - t * 30 + i * 5);
      d.line(px, py, nx, ny, 6 + j * 0.9 + run, 7 + j + run);
      px = nx;
      py = ny;
    }
    d.disc(px, py, 0.9 + 0.7 * rnd(i + 440), 15, MAX);
    // and breaks into drops
    const q = (t * 3.1 + rnd(i + 470)) % 1;
    const k = age + q * 0.22;
    d.plot(x + vx * k, y + vy * k + 95 * k * k, 15 * (1 - q), MAX);
  }
  d.glow(x, y - 2, 12, 10);
}

/** The mouth of the big pipe, seen from in front and running full. */
function outfall(d: Dots, x: number, y: number, t: number): void {
  for (let py = 0; py < 32; py++)
    for (let px = x - 17; px <= x + 17; px++) {
      const dx = px - x;
      const dy = py - y;
      const r = Math.sqrt(dx * dx + dy * dy);
      const own = rnd(px + 800);
      // over the lip and down, in ropes
      const lip = 7 + 3 * (1 - (dx * dx) / 150) + 0.8 * wob(px * 0.9 + t * 9);
      if (Math.abs(dx) < 12.5 && dy > lip - 6) d.plot(px, py, 11 - Math.abs(dx) * 0.3 + 4 * wob(own * 40 + py * (0.2 + own * 0.3) - t * (20 + own * 9)) + (dy < lip - 4 ? 4 : 0));
      else if (r < 12.5) d.plot(px, py, 1 + (r > 11 ? 3 : 0));
      else if (r < 16.8) d.plot(px, py, 7.5 - (5 * (dx + dy)) / r + (r < 13.6 || r > 16 ? -3 : 0));
    }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39;
    if (i === 1 || i === 2) continue;
    d.disc(x + Math.cos(a) * 14.7, y + Math.sin(a) * 14.7, 1.2, 15);
  }
  plume(d, x - 9, 30, t, -2.8, -1.7, 44, 15, 12);
  plume(d, x + 9, 30, t + 3, -1.4, -0.3, 44, 15, 12);
}

/** One jet arcing out of the wall, `k` seconds since it broke through. */
function jet(d: Dots, x: number, y: number, k: number, t: number, i: number): void {
  const reach = Math.min(1, k / 0.2);
  for (let j = 0; j < 30 * reach; j++) {
    const u = j / 30;
    const px = x + u * (34 - i * 5);
    const py = y + u * u * (30 - i * 8);
    const r = 2.4 + u * 1.6;
    const run = wob(u * 16 - t * 24 + i);
    d.disc(px, py + 1, r, 5 + run, MAX);
    d.disc(px, py - r * 0.35, r * 0.55, 12 + 3 * run, MAX);
  }
}

/** Alongside the ball in a glass pipe. `run` is how far it has come and `end`
 * the column where the pipe stops. */
function pipeRide(d: Dots, t: number, run: number, end: number): void {
  for (let y = 2; y < 30; y++) {
    const s = (y - 15.5) / 14;
    const round = Math.sqrt(1 - s * s);
    const x1 = Math.min(128, end);
    for (let x = 0; x < x1; x++) {
      const w = wob((x + run) * 0.1 + s * 4) * wob((x + run) * 0.033 - s * 7 + t * 2);
      d.plot(x, y, 2 + 4.5 * round + (w > 0.3 ? w * 7 : 0) + (s < -0.62 && s > -0.8 ? 7 : 0) + (Math.abs(s) > 0.94 ? 5 : 0));
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = 150 - ((run + i * 46) % 184);
    if (x < end) collar(d, x);
  }
  if (end < 128) collar(d, end);
}

/** A bolted collar round that pipe. */
function collar(d: Dots, x: number): void {
  d.rect(x - 1, 0, 9, 32, 0);
  d.gradient(x, 0, 7, 16, 9, 15);
  d.gradient(x, 16, 7, 16, 12, 3);
  d.rect(x, 0, 1, 32, 3, ADD);
  for (let k = 0; k < 4; k++) d.rect(x + 2, 3 + k * 8, 3, 3, 3);
}

/** Three great pistons, a third of a turn apart. */
function pistons(d: Dots, art: Shot["art"], phase: number, level: number): void {
  for (let i = 0; i < 3; i++) piston(d, art, 64 + (i - 1) * 52, phase + i / 3, level);
}

/** One of them, its rod centred on x. */
function piston(d: Dots, art: Shot["art"], x: number, phase: number, level: number): void {
  const y = 2.5 + 6.5 * (1 + Math.cos(phase * TAU));
  d.rect(x - 19, 0, 38, 32, 1);
  bar(d, x - 16, -2, x - 16, 34, 2, level * 0.5);
  bar(d, x + 16, -2, x + 16, 34, 2, level * 0.5);
  bar(d, x, -2, x, y + 2, 4, level);
  // the cylinder, and the steam as the head comes home
  d.gradient(x - 13, 25, 26, 7, 1, 0);
  bar(d, x, 27, x, 34, 13, level * 0.7);
  d.rect(x - 13, 25, 26, 2, level * 0.85);
  bar(d, x, y + 12, x, 26, 2.5, level);
  d.sprite(art("head"), x - 12, y - 2);
  const since = phase % 1;
  if (since < 0.4)
    for (let side = -1; side <= 1; side += 2) d.glow(x + side * (13 + since * 22), 25 - since * 14, 4 + since * 12, 11 * (1 - since / 0.4));
}

/** The pump's casing about a centre, with its black middle left open to show
 * what is turning inside. */
function ringOnly(d: Dots, s: Sprite, cx: number, cy: number): void {
  const src = s.frames[0];
  for (let r = 0; r < s.h; r++)
    for (let c = 0; c < s.w; c++) {
      const v = src[r * s.w + c];
      if (v === CLEAR || (v < 3 && (c + 0.5 - s.w / 2) ** 2 + (r + 0.5 - s.h / 2) ** 2 < 132)) continue;
      d.plot(cx + c - s.w / 2, cy + r - s.h / 2, v);
    }
}

/** The pump's wheel: five curved blades. */
function impeller(d: Dots, cx: number, cy: number, r: number, angle: number, level: number): void {
  const y1 = Math.min(31, Math.ceil(cy + r));
  const x1 = Math.min(127, Math.ceil(cx + r));
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > r) continue;
      const a = ((Math.atan2(dy, dx) - angle) / TAU) * 5 + (q / r) * 0.9;
      const k = a - Math.floor(a);
      d.plot(x, y, q < r * 0.24 ? level : k < 0.55 ? level * (0.35 + k * 1.1) : 0);
    }
}

const book: SceneBook = {
  scenes,
  /** Light through the street grating on a little black water, with a drip now
   * and then; in HIGH WATER the water is up round the score and the alarm is
   * going. */
  ambient(d, t, _art, mode) {
    if (mode) {
      const face = Math.cos(t * 2.6);
      d.beam(114, 10, face > 0 ? Math.PI : 0, 0.2, 130 * Math.abs(face), 4, 0, MAX);
      sea(d, t * 0.8, 12 + 2 * wob(t * 0.5), 1.6, 3, 1, 4);
      return;
    }
    for (let i = 0; i < 5; i++) d.beam(4 + i * 24 + 3 * wob(t * 0.3 + i), -12, 1.2, 0.07, 56, 4, 2, MAX, 11);
    for (let i = 0; i < 10; i++) {
      const k = t * 0.05 * (1 + rnd(i)) + rnd(i + 20);
      const u = k - Math.floor(k);
      d.plot(40 + rnd(i + 40) * 50 + u * 14, u * 27, 4, MAX);
    }
    sea(d, t * 0.5, 27, 1, 2.8, 1, 4);
    const k = (t * 0.45) % 1;
    const at = 12 + rnd(Math.floor(t * 0.45)) * 104;
    if (k < 0.16) d.plot(at, 27 * (k / 0.16) ** 2, 4, MAX);
    else if (k < 0.6) for (let side = -1; side <= 1; side += 2) d.rect(at + side * (k - 0.16) * 34 - 1, 27, 3, 1, 4, MAX);
  },
  attract: [
    ["floodgate", { caption: "FLOODGATE OPEN", sub: "SHOOT THE DRAIN" }],
    ["return", { caption: "OUTFLOW", value: rules.sumpPlay.outflowLadder[rules.sumpPlay.outflowLadder.length - 1] }],
    ["high-water", { caption: "HIGH WATER", sub: `ALL SCORES ×${rules.highWater.scoreFactor}`, loopS: 2.5 }],
  ],
};
export default book;
