import type { SonarState } from "../../../game/tidebreaker";
import rules from "../../../../design/tables/tidebreaker/rules.json";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, CLEAR, MAX, SLAM_S, STYLE, SUB, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor,
  type Dots, type Sprite,
} from "../Dots";
import { award, prize, steelBall } from "../shared";

/**
 * Tidebreaker on the display: a brass bell on a long chain, and what is down
 * there with it. Sprites are in design/dmd-scenes/tidebreaker.svg.
 */

const TAU = Math.PI * 2;
type Art = Shot["art"];

// ─────────────── the water ───────────────

/** One bubble: a rim and the light caught in it. */
function bubble(d: Dots, x: number, y: number, r: number, level: number): void {
  if (r < 1) {
    d.plot(x, y, level, MAX);
    return;
  }
  d.ring(x, y, r, 1, level * 0.75, MAX);
  d.plot(x - r * 0.4, y - r * 0.5, level * 1.4, MAX);
}

/** Bubbles going up past the panel for ever, from a strip `w` dots wide. */
function bubbles(d: Dots, t: number, seed: number, n: number, x0: number, w: number, speed: number, level: number): void {
  for (let i = 0; i < n; i++) {
    const size = i % 5;
    const v = speed * (0.55 + 0.45 * rnd(seed + i * 3)) * (1 + size * 0.1);
    const along = rnd(seed + i * 3 + 1) * 44 + t * v;
    const y = 37 - (along - Math.floor(along / 44) * 44);
    const x = x0 + rnd(seed + i * 3 + 2) * w + Math.sin(t * 4 + i * 2.1) * (0.6 + size * 0.3);
    bubble(d, x, y, size < 2 ? 0 : size * 0.8 - 0.4, level * (0.6 + 0.1 * size));
  }
}

/** A burst of bubbles let go at time 0, flung out and then rising. */
function gush(d: Dots, cx: number, cy: number, t: number, seed: number, n: number, speed: number, level = 13): void {
  if (t < 0) return;
  for (let i = 0; i < n; i++) {
    const a = rnd(seed + i * 4) * TAU;
    const v = speed * (0.25 + 0.75 * rnd(seed + i * 4 + 1));
    const reach = (v * (1 - Math.exp(-4 * t))) / 4;
    const y = cy + Math.sin(a) * reach - 26 * t * t * (0.5 + rnd(seed + i * 4 + 2));
    if (y < -5) continue;
    const r = (i % 4) * 0.9 * Math.min(1, 0.5 + t * 2);
    bubble(d, cx + Math.cos(a) * reach + Math.sin(t * 9 + i) * 0.8, y, r, level * (1 - ramp(t, 0.5, 1.5)));
  }
}

/** Shafts of daylight leaning down from the surface, drifting. */
function shafts(d: Dots, t: number, level: number): void {
  if (level <= 0) return;
  for (let i = 0; i < 4; i++) {
    const x = 6 + i * 36 + 7 * Math.sin(t * 0.5 + i * 2.2);
    d.beam(x, -14, 1.83 + 0.08 * Math.sin(t * 0.7 + i * 1.3), 0.11, 62, level * (0.75 + 0.25 * Math.sin(t * 1.9 + i * 2)), 0, MAX, 10);
  }
}

/** A smooth hill-and-dale line through repeatable random heights, 0 to 1. */
function hills(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(rnd(seed + i), rnd(seed + i + 1), f * f * (3 - 2 * f));
}

/** The sea bed, its crest lit, scrolled by `x0` dots and lowest at row `y`. */
function seabed(d: Dots, x0: number, y: number, high: number, level: number, seed: number): void {
  for (let x = 0; x < 128; x++) {
    const h = high * hills((x + x0) / 15, seed) + 1.6 * hills((x + x0) / 4, seed + 50);
    const top = Math.round(y - h);
    for (let r = Math.max(0, top); r < 32; r++) d.plot(x, r, r === top ? level : r === top + 1 ? level * 0.5 : level * 0.26);
  }
}

/** Takes light away from x0 to x1, soft at both edges, so words can stand. */
function dim(d: Dots, x0: number, x1: number, by: number): void {
  if (by <= 0) return;
  for (let x = Math.max(0, x0); x < Math.min(128, x1); x++) d.rect(x, 0, 1, 32, by * Math.min(1, (x - x0 + 2) / 16, x0 <= 0 ? 1 : 9, x1 >= 128 ? 1 : (x1 - x) / 16), SUB);
}

// ─────────────── the gear ───────────────

/** A chain from one point to another: fat and thin links by turns, running
 * along itself by `run` dots. */
function chain(d: Dots, x0: number, y0: number, x1: number, y1: number, run = 0, level = 11): void {
  const len = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2) || 1;
  const dx = (x1 - x0) / len;
  const dy = (y1 - y0) / len;
  for (let i = 0; i <= len; i++) {
    const x = x0 + dx * i;
    const y = y0 + dy * i;
    const k = Math.floor(i - run) & 3;
    if (k < 2) {
      d.plot(x - dy, y + dx, level);
      d.plot(x + dy, y - dx, level * 0.55);
      d.plot(x, y, 0);
    } else d.plot(x, y, level);
  }
}

/** The bell with its crown at (x, y), lamps lit, on its chain. */
function bell(d: Dots, art: Art, x: number, y: number, t: number): void {
  chain(d, x + Math.sin(t * 1.1) * 1.5, -3, x, y, 0, 10);
  loose(d, art, x, y);
}

/** The same bell with nothing holding it. */
function loose(d: Dots, art: Art, x: number, y: number): void {
  d.carve(art("bell"), x - 15, y);
  d.sprite(art("bell"), x - 15, y);
  d.glow(x - 12.5, y + 13.5, 9, 9);
  d.glow(x + 12.5, y + 13.5, 9, 9);
}

/** The bell a long way off: 13 dots wide, its crown at (x, y). */
function farBell(d: Dots, art: Art, x: number, y: number, t: number): void {
  const s = art("bell-small");
  chain(d, x + Math.sin(t * 1.3), -3, x, y, 0, 9);
  d.carve(s, x - 6, y);
  d.sprite(s, x - 6, y);
  d.glow(x, y + 7.5, 9, 7);
}

/** A shoal going left in its own time. */
function shoal(d: Dots, art: Art, t: number, x: number, y: number, n: number, gain: number): void {
  for (let i = 0; i < n; i++)
    d.sprite(art("fish"), x + (i % 3) * 11 + rnd(i) * 6 + Math.sin(t * 5 + i) * 1.5, y + ((i * 7) % 15) + Math.sin(t * 4 + i * 2), t * 8 + i, MAX, gain);
}

/** A sprite turned and scaled, with a black edge round it. */
function cutOut(d: Dots, s: Sprite, x: number, y: number, scale: number, angle: number, frame = 0): void {
  if (scale > 1.5) {
    // big enough that two corners will do, at half the cost
    d.stamp(s, x - 1, y - 1, scale, angle, frame, undefined, -15);
    d.stamp(s, x + 1, y + 1, scale, angle, frame, undefined, -15);
  } else {
    d.stamp(s, x - 1, y, scale, angle, frame, undefined, -15);
    d.stamp(s, x + 1, y, scale, angle, frame, undefined, -15);
    d.stamp(s, x, y - 1, scale, angle, frame, undefined, -15);
    d.stamp(s, x, y + 1, scale, angle, frame, undefined, -15);
  }
  d.stamp(s, x, y, scale, angle, frame);
}

/** Ripples of sound: `n` arcs spreading from a point, the first let go at 0. */
function pings(d: Dots, cx: number, cy: number, t: number, n: number, gap: number, speed: number, level: number, width = 2): void {
  for (let i = 0; i < n; i++) {
    const u = t - i * gap;
    const lit = level * (1 - ramp(u * speed, 20, 130));
    if (u > 0 && lit >= 1) d.ring(cx, cy, 3 + u * speed, width, lit, MAX);
  }
}

// ─────────────── Leviathan ───────────────

/**
 * Its eye, lids and all, across the whole panel. `open` runs from 0 (shut) to
 * 1; `slit` is half the width of the pupil; (gx, gy) is where it looks.
 */
function eye(d: Dots, art: Art, cx: number, cy: number, open: number, slit: number, gx: number, gy: number, t: number): void {
  const ix = cx + gx;
  const iy = cy + gy;
  d.sprite(art("iris"), ix - 23, iy - 23);
  // the slit, its rim on fire
  if (slit > 0)
    for (let y = 0; y < 32; y++) {
      const q = (y - iy) / 20;
      const half = slit * (1 - q * q);
      if (half < 0.3) continue;
      d.rect(ix - half - 1, y, half * 2 + 2, 1, 15, MAX);
      d.rect(ix - half, y, half * 2, 1, 0);
    }
  d.disc(ix - 8.5, iy - 7, 2.6, 15, MAX);
  d.disc(ix + 9, iy + 6.5, 1.3, 13, MAX);
  for (let x = 0; x < 128; x++) {
    const e = (x - cx) / 62;
    const a = Math.max(0, 1 - e * e);
    const lean = e * 2.5;
    const top = cy + lerp(4 * a, -15.5 * a ** 0.75, open) + lean;
    const foot = cy + lerp(4 * a + 1, 13 * a ** 0.9, open) + lean;
    // the white of it, dark in the corners and under the lid
    for (let y = Math.max(0, Math.round(top)); y < foot && y < 32; y++) {
      if ((x - ix) * (x - ix) + (y - iy) * (y - iy) > 22.5 * 22.5) d.plot(x, y, 6.5 - 4.5 * Math.abs(e) + (((x * 3 + y * 7) % 23) === 0 ? 3 : 0));
      if (y - top < 3) d.plot(x, y, 5 - (y - top), SUB);
    }
    // plates of hide above, each with its own light
    const plate = x / 15 + 40;
    const seam = plate - Math.floor(plate);
    for (let y = Math.min(31, Math.round(top) - 1); y >= 0; y--) {
      const q = top - y;
      let v = q < 1.5 ? 12 : q < 2.6 ? 1 : 9 - q * 0.45 - seam * 3.5;
      if (seam < 0.08 && q > 2) v = 0;
      d.plot(x, y, v < 1 ? 1 : v);
    }
    // and scales below
    for (let y = Math.max(0, Math.round(foot)); y < 32; y++) {
      const q = y - foot;
      const row = Math.floor(q / 3);
      const cell = (x + (row & 1) * 3) % 6;
      d.plot(x, y, q < 1.2 ? 11 : q < 2.2 ? 1 : 5.5 - q * 0.25 - (Math.floor(q) % 3 === 2 - (cell === 0 ? 1 : 0) ? 3 : 0));
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = ((i + 0.55) * 15) % 135;
    const e = (x - cx) / 62;
    const a = Math.max(0, 1 - e * e);
    const y = cy + lerp(4 * a, -15.5 * a ** 0.75, open) + e * 2.5 - 6;
    d.disc(x, y, 1.3, 9 + 5 * Math.sin(t * 2.5 + i), MAX);
  }
}

/** The jaws from inside the glass: `gap` is how many dots apart they stand. */
function jaws(d: Dots, art: Art, gap: number, dx = 0, gain = 0): void {
  const top = art("fangs-top");
  const low = art("fangs-low");
  if (gap > 32) return;
  d.sprite(top, dx, -gap / 2, 0, undefined, gain);
  d.sprite(low, -dx, 14 + gap / 2, 0, undefined, gain);
}

/** The same jaws wide open round the words: the teeth come in at the sides,
 * where there is room for them. */
function maw(d: Dots, art: Art, gap: number, dx: number, gain: number): void {
  const top = art("fangs-top");
  const low = art("fangs-low");
  for (let x = 0; x < 128; x++) {
    const c = Math.min(127, Math.max(0, Math.round(x - dx)));
    const e = Math.abs(x - 64) / 64;
    const at = Math.round(gap / 2 - 11 * e * e * e);
    const v = gain * (1 - e * e);
    for (let y = 0; y < top.h; y++) {
      const a = top.frames[0][y * top.w + c];
      const b = low.frames[0][y * low.w + c];
      if (a !== CLEAR) d.plot(x, y - at, a + v);
      if (b !== CLEAR) d.plot(x, 14 + y + at, b + v);
    }
    // gum, as far as the edge of the panel
    for (let y = -at - 1; y >= 0; y--) d.plot(x, y, 3);
  }
}

/** A length of its body swimming by, thick end to the right: plates, each
 * with a dark edge behind it, a ragged fin, and a row of lights. */
function coil(d: Dots, t: number, x: number, y: number, r: number, n: number, amp: number, level: number): void {
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < n; i++) {
      const px = x + i * r * (r > 15 ? 0.9 : 0.6);
      if (px < -r || px > 128 + r) continue;
      const py = y + Math.sin(px * 0.045 - t * 3.4) * amp;
      const size = r * (0.2 + 0.8 * ease.out(Math.min(1, (i * 1.6) / n)));
      if (pass) {
        if (i % 2 === 0) d.disc(px - size * 0.3, py + size * 0.3, r > 9 ? 1.6 : 0.7, level + 4, MAX);
        continue;
      }
      d.line(px, py - size, px - size * 0.5, py - size - 1.5 - (i % 2) * r * 0.2, level, level * 0.5);
      d.disc(px - Math.max(1, r * 0.13), py, size, level * 0.1);
      d.sphere(px, py, size, level * (i % 2 ? 1 : 0.85), -0.35, -0.85, 0.4, undefined, 0.16);
    }
}

/** Its head at x, and the neck behind that as far as the edge of the panel. */
function head(d: Dots, art: Art, t: number, x: number, shut: number): void {
  if (x > 0) coil(d, t, x - 180, 20, 12, 28, 2, 12);
  d.carve(art("head"), x, 0, shut);
  d.sprite(art("head"), x, 0, shut);
}

// ─────────────── going down ───────────────

/** Phase of a whirlpool's arms, in turns, and how far off its ellipse lies:
 * worked out once, for half a panel more each way. */
const WIDE = 256;
const TALL = 64;
const SWIRL = new Float32Array(WIDE * TALL);
const DISH = new Float32Array(WIDE * TALL);
for (let y = 0, i = 0; y < TALL; y++)
  for (let x = 0; x < WIDE; x++, i++) {
    const dx = x - WIDE / 2;
    const dy = y - TALL / 2;
    DISH[i] = Math.sqrt(dx * dx * 0.2 + dy * dy);
    SWIRL[i] = (Math.atan2(dy * 2.2, dx) / TAU) * 2 + 1.15 * Math.log(DISH[i] + 1.5);
  }

/** How far out from the side of the panel the rock of one step stands: `n` is
 * the step, and every other one is a deep one, so there are always ledges. */
function step(n: number, seed: number, wide: number, rough: number): number {
  return wide + rough * ((n & 1 ? 0.55 : 0) + 0.45 * rnd(n * 3 + seed));
}

/** One side of the trench: black rock in steps, light lying along the ledges,
 * and weed growing on them. `down` is how many dots of it have gone by. */
function rock(d: Dots, t: number, side: number, down: number, wide: number, rough: number, high: number, seed: number, near: boolean): void {
  const x0 = side < 0 ? 0 : 127;
  const first = Math.floor(down / high);
  const last = Math.floor((down + 31) / high) + 1;
  for (let n = first; n <= last; n++) {
    const y0 = Math.round(n * high - down);
    const out = step(n, seed, wide, rough);
    const above = step(n - 1, seed, wide, rough);
    for (let y = Math.max(0, y0); y < Math.min(32, y0 + high); y++) {
      // each step is undercut, and its edge is not quite clean
      const edge = Math.round(out - (y - y0) * 0.45 + 1.4 * rnd(n * 31 + y - y0 + seed));
      d.rect(side < 0 ? 0 : 128 - edge, y, edge, 1, near ? 0 : 3);
      d.plot(x0 - side * (edge - 1), y, 8);
    }
    if (out <= above) continue;
    // the ledge, with the light on it
    const a = near ? above : above - 1;
    d.rect(side < 0 ? a : 128 - out - 1, y0, out - a + 1, 1, near ? 14 : 10);
    d.rect(side < 0 ? a : 128 - out, y0 + 1, out - a, 1, 5);
    if (!near || rnd(n * 7 + seed) < 0.3) continue;
    for (let k = 0; k < 3; k++) {
      const tall = 7 + 7 * rnd(n * 5 + k + seed);
      for (let r = 1; r < tall; r++) {
        const sway = Math.sin(t * 9 - r * 0.6 + k * 0.8 + n) * Math.min(r, 6) * 0.3;
        const x = Math.round(x0 - side * (out - 2 - k * 4 + sway));
        d.rect(x - 1, y0 - r, 4, 1, 0);
        d.plot(x, y0 - r, 5 + (8 * r) / tall);
        if (r < tall * 0.6) d.plot(x + 1, y0 - r, 5);
      }
    }
  }
}

/** A whirlpool seen from above, its eye at (cx, cy). */
function whirl(d: Dots, cx: number, cy: number, t: number, level: number, hole: number): void {
  const ox = WIDE / 2 - Math.round(cx);
  const oy = TALL / 2 - Math.round(cy);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const i = (y + oy) * WIDE + x + ox;
      const r = DISH[i];
      if (r < hole) continue;
      const arm = SWIRL[i] + t;
      const k = arm - Math.floor(arm);
      // each arm a smooth rise to a bright crest, then a drop into shadow
      const v = k < 0.82 ? 0.16 + 0.55 * k * k : 1 - (k - 0.82) * 4;
      d.plot(x, y, level * v * Math.min(1, (r - hole + 1) / 5) * (1 - 0.35 * ramp(r, 14, 34)));
    }
}

// ─────────────── the scenes ───────────────

const DIVE = ["D", "I", "V", "E"];
const LOCK = ["L", "O", "C", "K"];

const scenes: Record<string, SceneDef> = {
  /** Attract: down with the bell, then back and back, until what it hangs in
   * front of can be seen. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const back = ease.inOut(ramp(t, 0.6, 1.1));
      const named = ease.out(ramp(t, 1.45, 1.6));
      const sway = Math.sin(t * 1.3) * 1.5;
      // it looks up as the name lands, so the name can have the lower half
      const cy = lerp(15, 7, named);
      if (t > 0.65) {
        const blink = Math.abs(ramp(t, 2.75, 3.05) - 0.5) * 2;
        const open = ease.out(ramp(t, 0.68, 1.05)) * (0.08 + 0.92 * blink);
        const slit = lerp(5, 12, ease.out(ramp(t, 1.05, 1.3))) + 0.4 * Math.sin(t * 5);
        const look = 7 * ease.inOut(ramp(t, 2.1, 2.3)) - 14 * ease.inOut(ramp(t, 3.1, 3.3)) + 7 * ramp(t, 3.7, 3.85);
        eye(d, art, 64, cy, open, slit, look, 0, t);
        d.gradient(0, 15, 128, 17, 8 * named, 11 * named, SUB);
      } else {
        shafts(d, t, 9 * (1 - ramp(t, 0.1, 0.65)));
        bubbles(d, t, 3, 26, 0, 128, 95, 10);
      }
      // the bell, shrinking to a toy
      if (back < 0.97) {
        const k = lerp(1, 0.5, back);
        const y = lerp(-26, 15, ease.out(ramp(t, 0, 0.4))) - 5 * back;
        chain(d, 64 + sway * 2, -3, 64 + sway, y - 14 * k, -t * 20, 10);
        if (back > 0) cutOut(d, art("bell"), 64 + sway, y, k, 0);
        else {
          d.carve(art("bell"), 49 + sway, y - 15);
          d.sprite(art("bell"), 49 + sway, y - 15);
        }
        d.glow(64 + sway - 12.5 * k, y - 1.5 * k, 12 * k, 10);
        d.glow(64 + sway + 12.5 * k, y - 1.5 * k, 12 * k, 10);
      } else farBell(d, art, 64 + sway, lerp(3, -1, named), t);
      const style = titleFor(s.caption);
      d.slam(s.caption, 64, 18, style, t - 1.45);
      d.shine(s.caption, 64, 18, style, ramp(t, 2, 2.6));
      d.shine(s.caption, 64, 18, style, ramp(t, 3.3, 3.9));
      d.enter("PINBALL", 30, 6, STYLE.tiny, t - 1.9, "type", 0.04);
      d.enter("REVERIE", 97, 6, STYLE.tiny, t - 2.2, "type", 0.04);
      d.shake(t - 1.58, 4, 0.3);
    },
  },

  /** The Current breaks: the ball rides the wave right across the panel and
   * the wave leaves the words behind it. */
  current: {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const k = ramp(t, 0, 0.5);
      const x = lerp(104, -76, k * (0.6 + 0.4 * k));
      const u = t - 0.4;
      const calm = ramp(u, 0, 0.3);
      // the sea it came from, still running
      for (let c = Math.max(0, Math.round(x + 74)); c < 128; c++) {
        const swell = 9 * (1 - calm) * (x > -76 ? ramp(c, x + 74, x + 110) : 1);
        const top = 15 - swell + 2.2 * Math.sin(c * 0.11 + t * 7) + 1.2 * Math.sin(c * 0.27 - t * 5) + 8 * calm;
        for (let y = Math.max(0, Math.round(top)); y < 32; y++) {
          const q = y - top;
          d.plot(c, y, q < 1 ? 13 : 9 - q * 0.35 - 2 * calm);
        }
      }
      d.streaks(t, 11, 18, Math.PI, 210, 26, 12 - 6 * calm);
      // the next one is already on its way, further out
      const next = lerp(150, -90, ramp(u, 0.05, 1.15));
      if (u > 0) d.sprite(art("breaker"), next, 2, 0, undefined, -5);
      if (x > -76) {
        // spindrift off the crest, and the ball in the barrel
        d.sprite(art("breaker"), x, -2);
        d.sparks(x + 14, 8, (t * 2.6) % 0.5, 40 + Math.floor(t * 5.2) * 40, 16, 70, 50, 0.5);
        const by = 20 + 3 * Math.sin(t * 17);
        d.line(x + 40, by + 4, x + 20, by, 2, 13);
        steelBall(d, x + 17, by, 5);
      }
      if (u > 0) {
        d.glow(0, 20, 110, 14 * (1 - ramp(u, 0, 0.25)));
        d.sparks(4, 20, u, 200, 30, 190, 90, 0.8);
        dim(d, 0, 128, 2 * calm);
      }
      // with no time for two beats, the points come with the words
      award(d, s, s.dur < 1.3 ? u + 0.34 : u);
      // spray, still coming down in front
      for (let i = 0; i < 14; i++) {
        const k = u * 1.5 + rnd(i + 70) - 0.25;
        if (u > 0.05 && k > 0 && k < 1) d.plot(rnd(i + 90) * 128 - 20 * k, k * k * 40 - 4, 14 * (1 - k * 0.5), MAX);
      }
    },
  },

  /** In the wizard mode every Current is bait: Leviathan goes for the ball. */
  bite: {
    durS: 1.75,
    enter: "push-left",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const snap = 0.4;
      const u = t - snap;
      d.streaks(t, 17, 16, Math.PI, 260 * (1 - ramp(u, 0, 0.4)) + 30, 24, 8);
      bubbles(d, t, 60, 12, 0, 128, 30, 6);
      if (u < 0) {
        const k = t / snap;
        const bx = lerp(62, 104, k);
        const by = 15 + 5 * Math.sin(t * 16);
        d.line(bx - 26, by, bx, by, 0, 11);
        steelBall(d, bx, by, 5.5);
        const x = lerp(-50, 50, ease.in(k));
        head(d, art, t, x, 0);
        d.glow(x + 24, 20, 24, 5);
        d.shake(t, 1.5, 0.4);
        return;
      }
      if (u > 0.1) d.rays(104, 16, 12, t * 2, 6 * (1 - ramp(u, 0.9, 1.3)), 5);
      d.glow(104, 16, 100, 15 * (1 - ramp(u, 0, 0.22)));
      d.sparks(104, 16, u, 70, 40, 170, 60, 0.9);
      dim(d, 30, 128, 2);
      // it lets go and hangs back, champing at the number
      const champ = (u + 0.2) % 0.52;
      const x = lerp(50, -31, ease.out(ramp(u, 0.02, 0.3))) + (u > 0.35 ? 5 * ease.in(ramp(champ, 0.1, 0.26)) * (1 - ramp(champ, 0.3, 0.5)) : 0);
      const shut = u < 0.16 || (champ > 0.24 && champ < 0.4) ? 1 : 0;
      prize(d, s.caption, s.points, u - 0.08, 81, 90);
      head(d, art, t, x, shut);
      d.shake(u, 5, 0.3);
    },
  },

  /** D-I-V-E: the letters sink and the bell goes after them. `caption` is the
   * depth, `sub` the bonus, `marks` the stages so far. */
  depth: {
    durS: 1.7,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const stage = s.marks.reduce<number>((n, on) => n + (on ? 1 : 0), 0);
      const floor = stage > 0 && stage === s.marks.length;
      const land = 0.62;
      const u = t - land;
      const fall = ease.out(ramp(t, 0.05, land));
      const fast = 1 - ramp(t, land - 0.15, land);
      // daylight, less of it each time
      shafts(d, t, Math.max(0, 9 - stage * 2.4) * (1 - 0.5 * fall));
      d.streaks(t, 21, 22, -Math.PI / 2, 250 * fast + 24, 4 + 16 * fast, 5 + 5 * fast);
      if (u > -0.1) {
        // who lives here: a shoal near the top, lamps with teeth further down
        if (stage < 4) shoal(d, art, t, lerp(140, 52, ramp(u, -0.1, 1.2)), 7, 7 - stage, -6);
        else for (let i = 0; i < 5; i++) d.glow(56 + i * 17 + 5 * Math.sin(t * 2 + i), 16 + 11 * Math.sin(i * 2.4 + t * 1.3), 7, 8 + 4 * Math.sin(t * 6 + i * 2));
      }
      bubbles(d, t, 7, 14, 40, 88, 40 + 90 * fast, 8);
      // the gauge runs past behind it
      const reel = (1 - fall) * 130;
      for (let i = -1; i < 9; i++) {
        const y = i * 5 - 2 + (reel % 5);
        const major = (((i - Math.floor(reel / 5)) % 5) + 5) % 5 === 0;
        d.rect(35, y, major ? 6 : 3, 1, major ? 12 : 7);
      }
      d.rect(34, 0, 1, 32, 9);
      if (floor) {
        const up = lerp(46, 31, ease.out(ramp(t, 0.35, land)));
        seabed(d, 20, up, 4, 11, 30);
        for (let i = 0; i < 9; i++) d.glow(17 + (i - 4) * (5 + 26 * ramp(u, 0, 0.5)) * 0.5, 29 - rnd(i) * 9 * ramp(u, 0, 0.5), 9, 7 * (1 - ramp(u, 0.1, 0.9)) * (u > 0 ? 1 : 0));
      }
      const jolt = u > 0 ? 4 * Math.exp(-u * 7) * Math.cos(u * 26) : 0;
      bell(d, art, 17, lerp(-22, floor ? -1 : 1, ease.out(ramp(t, 0, 0.35))) + jolt, t);
      if (u < 0) {
        // the four letters are the weight that takes it down
        for (let i = 0; i < 4; i++) {
          const k = t - i * 0.06;
          const y = k < 0.16 ? lerp(-14, 9, ease.out(ramp(k, 0, 0.16))) : 9 + 420 * Math.max(0, k - 0.24) ** 2;
          if (k > 0 && y < 34) d.printC(DIVE[i], 58 + i * 17, y, STYLE.title);
        }
        return;
      }
      const room = 84;
      const title = titleFor(s.caption, room);
      if (title === STYLE.title) d.punch(s.caption, 84, 10, title, 1.35, u);
      else {
        d.slam(s.caption, 85, 5, title, u);
        d.shine(s.caption, 85, 5, title, ramp(u, 0.4, 0.8));
      }
      d.slam(s.sub, 85, 21, lineFor(s.sub, room), u - 0.2);
      d.shine(s.sub, 85, 21, lineFor(s.sub, room), ramp(u, 0.65, 1));
      d.shake(u - SLAM_S, 3);
    },
  },

  /** Four bolts, one wheel, two doors, and the sea coming in. */
  airlock: {
    durS: 1.8,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const burst = 0.5;
      const u = t - burst;
      const apart = 80 * ease.out(ramp(u, 0, 0.3));
      if (u > 0) {
        d.glow(64, 16, 84, 15 * (1 - ramp(u, 0.05, 0.5)) + 3);
        // the chamber floods
        for (let x = 0; x < 128; x++) {
          const top = lerp(34, 9, ease.out(ramp(u, 0, 0.9))) + 2.5 * Math.sin(x * 0.12 + t * 9) * Math.exp(-u * 1.2) + 1.1 * Math.sin(x * 0.3 - t * 6);
          for (let y = Math.max(0, Math.round(top)); y < 32; y++) d.plot(x, y, y - top < 1 ? 11 : 5 - (y - top) * 0.1);
        }
        gush(d, 64, 18, u, 120, 46, 190, 12);
        bubbles(d, t, 130, 16, 0, 128, 46, 7);
      }
      for (let side = 0; side < 2; side++) {
        const way = side ? 1 : -1;
        const x = (side ? 64 : 24) + way * apart;
        d.sprite(art("door"), x, 0, 0, undefined, 0, side === 1);
        d.rect(side ? x + 40 : x - 40, 0, 40, 32, 3);
        for (let i = 0; i < 2; i++) {
          const n = side * 2 + i;
          const bx = (side ? 109 : 4) + way * apart;
          const by = i * 15.5 - 0.5;
          const k = t - 0.05 - n * 0.08;
          // thrown one after another
          d.sprite(art("bolt"), bx, by, k > 0 ? 1 : 0);
          d.glow(bx + 7, by + 8, 15, 13 * (1 - ramp(k, 0, 0.2)) * (k > 0 ? 1 : 0));
          if (apart < 4) d.printC(LOCK[n], bx + 7.5, by + 4, k > 0 ? INK : STYLE.smallDim);
        }
      }
      // the wheel stays on the left door
      const spin = 9 * ease.inOut(ramp(t, 0.05, 0.48));
      const wx = 64 - apart;
      if (wx > -14) cutOut(d, art("wheel"), wx, 16, 1.15, spin);
      d.shake(t - 0.06, 1.5, 0.5);
      d.shake(u, 4, 0.3);
      award(d, s, u - 0.04);
    },
  },

  /** The hatch blows off in your face and everything goes up with the ballast:
   * the ball, and then the bell, all the way to the surface. */
  hatch: {
    durS: 1.7,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const blow = 0.4;
      const u = t - blow;
      if (u < 0) {
        const k = t / blow;
        const jig = Math.floor(t * 45);
        const x = 64 + (rnd(jig) - 0.5) * 3 * k;
        const y = 16 + (rnd(jig + 50) - 0.5) * 2 * k;
        bubbles(d, t, 9, 18, 0, 128, 60, 7);
        // it is coming out round the rim already, and the bolts are going
        d.rays(x, y, 7, rnd(Math.floor(t * 20)) * 2, 14 * k, 13);
        d.stamp(art("hatch"), x, y, 1);
        for (let i = 0; i < 6; i++) {
          const q = t - 0.1 - i * 0.045;
          if (q < 0) continue;
          const a = i * 2.3 + 0.4;
          const r = 14 + q * 210;
          d.line(x + Math.cos(a) * 15, y + Math.sin(a) * 15, x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 11);
          d.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4 + q * 7, 15);
        }
        return;
      }
      const up = ramp(u, 0.02, 0.6);
      const rush = 1 - ramp(u, 0.55, 0.8);
      // water tearing past, and daylight coming
      shafts(d, t, 3 + 7 * up);
      d.streaks(t, 31, 26, Math.PI / 2, 420 * rush + 20, 20 * rush + 2, 11 * rush);
      const sky = lerp(-8, 13, ease.out(ramp(u, 0.6, 0.85)));
      const bob = u > 0.72 ? 3.5 * Math.exp(-(u - 0.72) * 3) * Math.sin((u - 0.72) * 17) : 0;
      const y = lerp(44, -8, ease.out(ramp(u, 0.08, 0.3))) - 4 * ramp(u, 0.52, 0.64) + 12 * ease.out(ramp(u, 0.66, 0.84)) - bob + (rnd(Math.floor(t * 40)) - 0.5) * 2 * rush;
      for (let pass = 0; pass < 2; pass++) {
        // the sea and the sky, then the bell, then the water it floats in
        for (let x = pass ? 91 : 0; x < (pass ? 122 : 128) && u > 0.58; x++) {
          const top = Math.round(sky + 1.3 * Math.sin(x * 0.17 + t * 6) + 4 * Math.exp(-(u - 0.6) * 4) * Math.sin(Math.abs(x - 106) * 0.3 - (u - 0.6) * 24));
          if (!pass) d.rect(x, 0, 1, top, 0);
          if (top < 0) continue;
          d.plot(x, top, 13);
          if (pass) d.rect(x, top + 1, 1, 31, 5, SUB);
          for (let r = top + 1; r < 32; r++) d.plot(x, r, 6.5 - (r - top) * 0.3, MAX);
        }
        if (pass || u < 0.08) continue;
        plume(d, t, 106, y + 27, 15 - 8 * ramp(u, 0.62, 0.95));
        loose(d, art, 106, y);
      }
      d.sparks(106, 14, u - 0.64, 340, 34, 130, 190, 0.8);
      if (u < 0.3) {
        d.glow(64, 30, 90, 15 * (1 - u / 0.3));
        steelBall(d, 64, lerp(40, -60, ramp(u, 0.02, 0.24)), 7);
      }
      award(d, s, u - 0.14, 42, 82);
      if (u < 0.18) {
        const k = u / 0.18;
        d.stamp(art("hatch"), 64 + 30 * k, 16 - 10 * k, 1 + 9 * k * k, 2.4 * k);
      }
      d.shake(u, 6, 0.4);
      d.shake(u - 0.62, 3, 0.2);
    },
  },

  /** Into the gutter, round and down, and out again. */
  gutter: {
    durS: 1.75,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      const down = 0.72;
      const u = t - down;
      const calm = ramp(u, 0, 0.2);
      whirl(d, 64, 16, t * (1.1 + 1.2 * Math.min(t, down)), 14 - 6 * calm, 3 + 2 * Math.sin(t * 9) + 3 * calm);
      if (u < 0) {
        const k = t / down;
        const a = -0.6 + 13 * k * k + 3 * k;
        const r = lerp(56, 3, ease.inOut(k));
        for (let i = 9; i > 0; i--) {
          const b = a - i * 0.09;
          d.disc(64 + Math.cos(b) * r * 1.02, 16 + Math.sin(b) * r * 0.26, 3.5 * (1 - i / 12), 15 - i, MAX);
        }
        const x = 64 + Math.cos(a) * r;
        const y = 16 + Math.sin(a) * r * 0.26;
        const size = lerp(6.5, 1.6, k);
        d.disc(x, y, size + 1, 0);
        steelBall(d, x, y, size);
        return;
      }
      d.ring(64, 16, 4 + u * 170, 4, 15 * (1 - ramp(u, 0, 0.5)), MAX);
      d.glow(64, 16, 60, 15 * (1 - ramp(u, 0, 0.25)));
      award(d, s, u - 0.12);
      if (u < 0.34) {
        // and it spits the ball straight back
        const k = u / 0.34;
        const r = lerp(2, 30, k * k);
        d.disc(64 - 70 * k * k, 16 + 26 * k * k, r + 1.5, 0);
        steelBall(d, 64 - 70 * k * k, 16 + 26 * k * k, r);
      }
      d.shake(u, 3, 0.25);
    },
  },

  /** Down the trench: two walls of rock going by, and the ball falling between
   * them out of the light. */
  trench: {
    durS: 1.6,
    enter: "push-up",
    exit: "iris-close",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.54;
      const calm = ramp(u, 0, 0.3);
      // how far it has fallen: fast, then only drifting behind the words
      const fell = 150 * Math.min(t, 0.54) + 34 * Math.max(0, u);
      const shut = ease.inOut(ramp(t, 0.05, 0.5)) - calm;
      const mid = 64 + 5 * Math.sin(t * 5);
      const lit = lerp(13, 6.5, calm);
      for (let y = 0; y < 32; y++) {
        const row = lit * (1 - y * 0.023);
        for (let x = 12; x < 116; x++) d.plot(x, y, row - Math.abs(x - mid) * 0.1);
      }
      for (let side = -1; side <= 1; side += 2) rock(d, t, side, fell * 0.45 + 40, 24 + 12 * shut, 14, 7, side > 0 ? 50 : 450, false);
      bubbles(d, t, 15, 12, 30, 68, 60, 13 - 4 * calm);
      const x = mid + 6 * Math.sin(t * 8);
      const y = lerp(4, 20, ease.out(ramp(t, 0, 0.3))) + 110 * Math.max(0, u + 0.06) ** 2 * 6;
      if (y < 40) {
        // its own trail, wobbling up behind it
        for (let i = 6; i > 0; i--) {
          const r = 0.9 + i * 0.4;
          const bx = x + Math.sin(t * 15 - i * 1.3) * (1.8 + i * 0.6);
          const by = y - 4 - i * 4.6;
          d.disc(bx, by, r + 0.9, 3);
          d.ring(bx, by, r, 1, 15);
        }
        d.disc(x, y, 7.1, 0);
        steelBall(d, x, y, 6.3);
      }
      for (let side = -1; side <= 1; side += 2) rock(d, t, side, fell, 7 + 15 * shut, 13, 11, side > 0 ? 90 : 690, true);
      d.glow(64, 16, 70, 13 * (1 - ramp(u, 0, 0.2)) * (u > 0 ? 1 : 0));
      award(d, s, u);
    },
  },

  /** The winch takes the strain and the crate comes up out of the dark. */
  winch: {
    durS: 1.55,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const jerk = ease.out(ramp(t, 0.02, 0.16)) * 0.5 + ease.inOut(ramp(t, 0.22, 0.6)) * 0.5;
      const turn = jerk * 11 + Math.max(0, t - 0.6) * 0.8;
      bubbles(d, t, 51, 16, 0, 128, 70, 6);
      d.streaks(t, 55, 10, Math.PI / 2, 130 * (1 - ramp(t, 0.5, 0.9)), 9, 7);
      // the drum, close to, and the chain it is winding in
      const sway = Math.sin(t * 6) * 1.4 * (1 - 0.5 * ramp(t, 0.8, 1.4));
      const y = lerp(40, 7, jerk) + (t > 0.6 ? Math.abs(Math.sin((t - 0.6) * 8)) * -2 * Math.exp(-(t - 0.6) * 4) : 0);
      chain(d, 112, 2, 15, 2, -turn * 14, 12);
      chain(d, 15, 2, 15 + sway, y - 1, turn * 14, 12);
      d.disc(14.5, 2, 3.5, 12);
      d.disc(14.5, 2, 1.5, 0);
      d.carve(art("crate"), 2 + sway, y);
      d.sprite(art("crate"), 2 + sway, y);
      // water off the crate
      for (let i = 0; i < 9; i++) {
        const k = (t * 2.3 + rnd(i + 5)) % 1;
        d.line(4 + i * 2.7 + sway, y + 19 + k * 16, 4 + i * 2.7 + sway, y + 21 + k * 20, 3, 11 * (1 - k));
      }
      cutOut(d, art("drum"), 113, 14, 1, turn);
      d.carve(art("winch-bed"), 94, 25);
      d.sprite(art("winch-bed"), 94, 25);
      if (jerk < 1 && t > 0.05) d.sparks(99, 4, (t * 3) % 0.4, 20 + Math.floor((t * 3) / 0.4) * 30, 7, 46, 90, 0.35);
      prize(d, s.caption, s.points, t - 0.38, 62, 64);
      d.shake(t - 0.02, 2, 0.15);
    },
  },

  /** Haul: a brass compass, held up close, its needle gone mad and then sure. */
  compass: {
    durS: 1.75,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const found = t - 0.5;
      const away = ease.inOut(ramp(found, -0.04, 0.12));
      const k = lerp(2.1, 1, away);
      const cx = lerp(64, 16, away);
      const spin = Math.min(1, t / 0.5);
      const wobble = found > 0 ? 0.6 * Math.exp(-found * 3.6) * Math.cos(found * 22) + 0.05 * Math.sin(t * 13) : 0;
      const a = -Math.PI / 2 + 23 * (spin * (2 - spin) - 1) + wobble;
      bubbles(d, t, 61, 22, 0, 128, 30, 7);
      d.beam(-4, -6, 0.5 + 0.12 * Math.sin(t * 2), 0.34, 120, 7, 0, MAX);
      if (away >= 1) {
        d.carve(art("compass"), 0, 0);
        d.sprite(art("compass"), 0, 0);
      } else cutOut(d, art("compass"), cx, 16, k, 0);
      d.printC("N", cx, away >= 1 ? 3 : 3 - 16 * (1 - away), STYLE.tiny);
      for (let i = 1; i < 8 && found < 0; i++) d.line(cx, 16, cx + Math.cos(a - i * 0.11) * 11 * k, 16 + Math.sin(a - i * 0.11) * 11 * k, 1, 11 - i * 1.3);
      needle(d, cx, 16, -Math.cos(a), -Math.sin(a), 9 * k, k, 7);
      needle(d, cx, 16, Math.cos(a), Math.sin(a), 11 * k, k, 15);
      d.disc(cx, 16, 1.5 * k, 15);
      d.disc(cx, 16, 0.6 * k, 3);
      // the glass catches the lamp
      const g = ((t * 0.9) % 1) * 46 - 8;
      for (let y = 4; y < 28; y++) if ((g + 4 - y * 0.5 - 16) ** 2 + (y - 16) ** 2 < 150 && away >= 1) d.rect(g + 4 - y * 0.5, y, 3, 1, 3, ADD);
      if (found > 0) {
        d.ring(cx, 16, 14 + found * 120, 3, 13 * (1 - ramp(found, 0, 0.5)), MAX);
        d.glow(cx, 2, 14, 13 * (1 - ramp(found, 0, 0.5)));
      }
      prize(d, s.caption, s.points, found - 0.04, 81, 88);
    },
  },

  /** Haul: the crate lands on the deck and comes apart. */
  crate: {
    durS: 1.75,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.24;
      const split = 0.52;
      const u = t - split;
      d.gradient(0, 27, 128, 5, 9, 4);
      for (let x = 7; x < 128; x += 14) d.rect(x, 27, 1, 5, 1);
      d.rect(0, 27, 128, 1, 12);
      if (u < 0) {
        const y = t < hit ? lerp(-26, 7, (t / hit) ** 2) : 7 - 5 * Math.abs(Math.sin((t - hit) * 11)) * Math.exp(-(t - hit) * 5);
        const k = t - hit;
        chain(d, 64, -2, 64, y, 0, k < 0 ? 11 : 11 - 40 * k);
        if (k > 0) {
          // light finds the cracks
          d.rays(64, 16, 9, 0.3 + k, 15 * ramp(k, 0.08, 0.28), 8);
          for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 5; i++) d.glow(64 + side * (14 + k * (40 + i * 24)), 28 - i * 0.8, 8, 7 * (1 - ramp(k, 0, 0.3)));
        }
        const jig = k > 0.05 ? (rnd(Math.floor(t * 40)) - 0.5) * 2.5 : 0;
        d.carve(art("crate"), 51 + jig, y);
        d.sprite(art("crate"), 51 + jig, y, 0, undefined, k > 0.1 ? k * 12 : 0);
        d.shake(k, 4, 0.2);
        return;
      }
      d.rays(64, 20, 12, t * 1.2, 9 * (1 - ramp(u, 0.3, 0.8)) + 5, 6);
      d.glow(64, 18, 96, 15 * (1 - ramp(u, 0, 0.3)));
      dim(d, 0, 128, 3 * ramp(u, 0.1, 0.3));
      // boards past your ears
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8 + 0.3;
        const r = u * (150 + 70 * rnd(i));
        if (u < 0.42) d.stamp(art("plank"), 64 + Math.cos(a) * r, 15 + Math.sin(a) * r * 0.6 + 30 * u * u, 1 + u * 6, a * 2 + u * 9);
      }
      d.sparks(64, 18, u, 410, 30, 150, 110, 0.9);
      prize(d, s.caption, s.points, u - 0.06);
      // straw, coming down a good while after
      for (let i = 0; i < 16; i++) {
        const k = u * (0.55 + 0.3 * rnd(i + 140)) + rnd(i + 160) * 0.4 - 0.15;
        const x = rnd(i + 180) * 128 + 5 * Math.sin(t * 5 + i);
        const tip = Math.sin(t * 7 + i * 2) * 2;
        if (u > 0.1 && k > 0) d.line(x - 2, k * 34 - 4 - tip, x + 2, k * 34 - 4 + tip, 6, 10);
      }
      d.shake(u, 5, 0.3);
    },
  },

  /** Haul: right, left, right again, and the captain's safe swings open. */
  safe: {
    durS: 1.95,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const swing = 0.6;
      const u = t - swing;
      if (u < 0.3) {
        // the whole door, close to, with the dial in front of you
        d.gradient(0, 0, 128, 32, 9, 5);
        for (let i = 0; i < 9; i++) d.rect(rnd(i + 20) * 90, 2 + i * 3.4, 20 + rnd(i + 40) * 50, 1, 1.2, ADD);
        d.rect(4, 0, 1, 32, 1);
        d.rect(5, 0, 1, 32, 12);
        for (let i = 0; i < 3; i++) {
          d.disc(1.5, 4 + i * 12, 1.4, 13);
          // what it has stopped at so far
          const k = t - CLICKS[i];
          const x = 54 + i * 25;
          d.rect(x - 1, 6, 23, 20, 12);
          d.rect(x - 1, 6, 22, 19, 1);
          d.rect(x, 7, 21, 18, 0);
          if (k > 0) {
            d.glow(x + 10, 16, 30, 13 * (1 - ramp(k, 0, 0.16)));
            d.printC(NUMBERS[i], x + 10.5, 10, k < 0.1 ? STYLE.hot : STYLE.title);
          }
        }
        const turn = 3.9 * ease.inOut(ramp(t, 0.02, CLICKS[0])) - 5.6 * ease.inOut(ramp(t, 0.19, CLICKS[1])) + 2.9 * ease.inOut(ramp(t, 0.36, CLICKS[2]));
        d.stamp(art("dial"), 28, 19, 1, turn);
        d.rect(25, 0, 7, 1, 15);
        d.rect(26, 1, 5, 1, 15);
        d.rect(27, 2, 3, 2, 15);
        d.rect(24, 0, 1, 2, 0);
        d.rect(32, 0, 1, 2, 0);
      }
      if (u > 0) {
        if (u < 0.3) DOOR.set(d.grid);
        // gold, and the light that comes off it
        d.gradient(0, 0, 128, 32, 2, 4);
        const light = 13 - 6 * ramp(u, 0.15, 0.5);
        for (let x = 0; x < 128; x++) d.rect(x, 0, 1, 30, lerp(light, 2, x / 128), MAX);
        d.rect(0, 30, 128, 2, 7);
        d.rect(0, 30, 128, 1, 11);
        for (let i = 0; i < 6; i++) {
          const row = i < 3 ? 0 : i < 5 ? 1 : 2;
          const x = (i - (row ? (row === 1 ? 3 : 5) : 0)) * 13 + row * 6.5;
          d.carve(art("ingot"), x, 22 - row * 8);
          d.sprite(art("ingot"), x, 22 - row * 8);
        }
        glints(d, t, 80, 4, 1, 36, 7, 22);
        d.glow(20, 16, 60, 11 * (1 - ramp(u, 0.1, 0.5)));
        if (u < 0.3) hinge(d, (u / 0.3) ** 1.4 * 1.55);
      }
      for (let i = 0; i < 3; i++) d.shake(t - CLICKS[i], 1.4, 0.06);
      d.shake(u, 3, 0.2);
      prize(d, s.caption, s.points, u - 0.27, 84, 88);
    },
  },

  /** Haul: the motherlode. The lid goes up and it does not stop coming. */
  motherlode: {
    durS: 2,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const lid = 0.5;
      const u = t - lid;
      if (u < 0) {
        // something in there wants to come out
        const k = t / lid;
        const hop = Math.abs(Math.sin(t * 24)) * 3 * k;
        d.rays(64, 14, 11, t * 0.8, 9 * k * k, 10);
        bubbles(d, t, 81, 14, 0, 128, 30, 6);
        seabed(d, 40, 34, 4, 9, 12);
        d.carve(art("chest"), 47 + Math.sin(t * 50) * k, 5 - hop);
        d.sprite(art("chest"), 47 + Math.sin(t * 50) * k, 5 - hop);
        d.rect(49, 16.5 - hop, 30, 1, 15 * k, MAX);
        return;
      }
      const words = ramp(u, 0.25, 0.45);
      d.rays(64, 12, 14, t * 1.3, 10 - 5 * words, 6);
      d.glow(64, 10, 100, 15 * (1 - ramp(u, 0, 0.3)));
      if (words < 1) {
        const y = 5 + 30 * ease.in(words);
        d.carve(art("chest"), 47, y, 1);
        d.sprite(art("chest"), 47, y, 1);
      }
      // the fountain, falling for as long as you look
      for (let i = 0; i < 24; i++) coin(d, art, u, i, 9 - 5 * words);
      dim(d, 0, 128, 3 * words);
      // a drift of it builds along the foot
      for (let x = 0; x < 128; x++) {
        const h = 5.5 * ramp(u, 0.3, 1.4) * (0.5 + hills(x / 9, 77));
        for (let r = 0; r < h; r++) d.plot(x, 31 - r, r > h - 1.2 ? 9 + 6 * rnd(x * 3 + Math.floor(t * 6)) : 5 + 3 * ((x + r * 2) % 3));
      }
      // and a few straight at you
      for (let i = 0; i < 5; i++) {
        const k = (u - i * 0.06) / 0.42;
        if (k > 0 && k < 1) d.stamp(art("coin"), 64 + (rnd(i + 30) - 0.5) * 190 * k, 12 + (rnd(i + 40) - 0.4) * 60 * k, 0.6 + 4.4 * k * k, k * 4, t * 14 + i);
      }
      prize(d, s.caption, s.points, u - 0.26);
      d.shake(u, 5, 0.3);
    },
  },

  /** A shoal in the last of the light. Then they bolt, and something goes over
   * that takes the light with it. */
  stirs: {
    durS: 1.6,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const bolt = 0.3;
      const u = t - 0.74;
      const gone = ramp(u, 0, 0.3);
      d.gradient(0, 0, 128, 32, 9, 3);
      shafts(d, t, 13 - 3 * gone);
      bubbles(d, t, 23, 10, 0, 128, 24, 9 - 3 * gone);
      const fled = 620 * Math.max(0, t - bolt) ** 2;
      for (let i = 0; i < 12; i++) {
        const x = 24 + (i % 4) * 22 + rnd(i) * 12 - t * 16 - fled * (0.7 + 0.5 * rnd(i + 9));
        const y = 2 + Math.floor(i / 4) * 8 + rnd(i + 30) * 4 + Math.sin(t * 5 + i);
        d.sprite(art("fish"), x, y + (fled ? (rnd(i + 60) - 0.5) * 40 * (t - bolt) : 0), t * (fled ? 24 : 8) + i, undefined, 3);
      }
      shadow(d, art, t, lerp(142, -112, ramp(t, 0.3, 1.6)));
      const style = lineFor(s.caption);
      d.gradient(0, 17, 128, 15, 2 * gone, 9 * gone, SUB);
      d.slam(s.caption, 64, 21, style, u);
      d.shine(s.caption, 64, 21, style, ramp(u, 0.3, 0.65));
      d.shake(t - 0.42, 1.6, 0.5);
    },
  },

  /** The wizard mode is lit: it goes by, close, and comes back far off. */
  lurks: {
    durS: 1.8,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.52;
      bubbles(d, t, 91, 18, 0, 128, 22, 7);
      if (u < 0) {
        // the head goes by, and then the rest of it, and the rest of it
        const x = lerp(-70, 190, t / 0.62);
        head(d, art, t, x, 1);
        d.shake(t, 2, 0.5);
      } else coil(d, t, lerp(130, -70, ramp(u, 0.12, 1.5)), 17, 7, 32, 6, 9);
      if (u < 0) return;
      dim(d, 0, 128, 1);
      d.glow(64, 16, 90, 12 * (1 - ramp(u, 0, 0.25)));
      const title = titleFor(s.caption, 124);
      d.slam(s.caption, 64, 3, title, u);
      d.shine(s.caption, 64, 3, title, ramp(u, 0.35, 0.8));
      if (u < 0.72 || u > 0.98 || Math.floor(u * 15) % 2) d.slam(s.sub, 64, 20, lineFor(s.sub), u - 0.2);
      d.shake(u - SLAM_S, 4);
    },
  },

  /** The start of LEVIATHAN: a lamp in the dark, the eye, the teeth. */
  leviathan: {
    durS: 2.4,
    enter: "iris-close",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const wake = 0.42;
      const shut = 1.12;
      const u = t - shut;
      if (u < 0) {
        const open = ease.out(ramp(t, wake, wake + 0.16));
        if (open > 0) {
          const slit = lerp(13, 2.2, ease.in(ramp(t, 0.66, 0.78)));
          eye(d, art, 64, 15, open, slit, 0, 0, t);
          d.flash(13 * (1 - ramp(t, 0.78, 0.88)) * (t > 0.78 ? 1 : 0));
        } else {
          // the lamp finds a flank, sliding by, and no end to it
          coil(d, t, -110 + t * 120, 20, 17, 30, 2, 9);
          const lean = Math.sin(0.5 + Math.sin(t * 8) * 0.7) * 1.1;
          for (let y = 0; y < 32; y++) {
            const from = Math.round(64 + (lean * y - 7 - y * 0.9) / 0.6);
            const to = Math.round(64 + (lean * y + 7 + y * 0.9) / 0.6) + 1;
            if (from > 0) d.rect(0, y, from, 1, 6, SUB);
            if (to < 128) d.rect(to, y, 128 - to, 1, 6, SUB);
          }
        }
        const x = 64 + 2 * Math.sin(t * 4);
        const drop = t > 0.78 ? 220 * (t - 0.78) ** 2 : 0;
        chain(d, 64, -3, x, -2 - drop, 0, 9);
        d.carve(art("bell-small"), x - 6, -2 - drop);
        d.sprite(art("bell-small"), x - 6, -2 - drop);
        d.glow(x, 5.5 - drop, 13, 9);
        d.shake(t - 0.78, 2.5, 0.5);
        if (t > 0.94) jaws(d, art, lerp(33, 0, ease.in(ramp(t, 0.94, shut))));
        return;
      }
      // wide open, and roaring: it is hot down there
      const roar = 1 - ramp(u, 0.8, 1.2);
      const gape = 15 * ease.back(ramp(u, 0.1, 0.35)) + 1.6 * Math.sin(t * 31) * roar;
      d.glow(64, 16, 60, 5 * ramp(u, 0.1, 0.3) * (0.8 + 0.2 * Math.sin(t * 27)));
      for (let i = 0; i < 2; i++) {
        const k = (t * 2.2 + i / 2) % 1;
        if (k < 0.7) d.ring(64, 16, 8 + k * 90, 2, 5 * (1 - k) * ramp(u, 0.1, 0.3), MAX);
      }
      maw(d, art, gape * 1.25, Math.sin(t * 37) * 0.8 * roar, -6 * ramp(u, 0.15, 0.4));
      d.flash(15 * (1 - ramp(u, 0, 0.12)));
      if (u < 0.7) d.sparks(64, 16, u, 520, 30, 200, 60, 0.7);
      const title = titleFor(s.caption);
      d.slam(s.caption, 64, 4, title, u - 0.2);
      d.shine(s.caption, 64, 4, title, ramp(u, 0.7, 1.15));
      d.slam(s.sub, 64, 19, lineFor(s.sub), u - 0.45);
      d.shake(u, 6, 0.55);
    },
  },

  /** It goes: a last look at the tail, then what it was worth. */
  "leviathan-over": {
    durS: 2.9,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const slap = 0.72;
      const page = 1.45;
      if (t < page) {
        const k = t - slap;
        d.stars(t, 91, 22, 0, 0, 8);
        d.glow(108, 6, 22, 7);
        d.disc(108, 6, 4.5, 14);
        const rise = ease.out(ramp(t, 0, 0.4));
        const y = k < 0 ? lerp(34, -1, rise) + Math.sin(t * 9) : -1 + 330 * k * k;
        const x = 42 + 2 * Math.sin(t * 7);
        if (y < 34) {
          d.carve(art("tail"), x, y);
          d.sprite(art("tail"), x, y);
          // it streams
          for (let i = 0; i < 12; i++) {
            const q = (t * 2.6 + rnd(i + 60)) % 1;
            d.line(x + 2 + i * 3.6, y + 8 + q * 26, x + 2 + i * 3.6, y + 11 + q * 30, 4, 11 * (1 - q));
          }
        }
        // black water with the moon on it
        for (let c = 0; c < 128; c++) {
          const heave = k > 0 ? 5 * Math.exp(-k * 3) * Math.sin(Math.abs(c - 64) * 0.16 - k * 22) : 0;
          const top = 25 + Math.sin(c * 0.13 + t * 3) - heave;
          for (let r = Math.max(0, Math.round(top)); r < 32; r++) d.plot(c, r, r - top < 1 ? 10 : 2 + ((c * 5 + r * 11 + Math.floor(t * 8) * 7) % 19 < 2 ? (Math.abs(c - 100) < 20 ? 9 : 4) : 0));
        }
        if (k > 0) {
          d.glow(64, 24, 70, 14 * (1 - ramp(k, 0, 0.3)));
          d.sparks(44, 25, k, 610, 26, 120, 170, 0.7);
          d.sparks(84, 25, k, 660, 26, 120, 170, 0.7);
          d.shake(k, 4, 0.35);
        }
        const style = titleFor(s.caption);
        if (k > 0) d.slam(s.caption, 64, 8, style, k - 0.02);
        return;
      }
      const u = t - page;
      shafts(d, t, 6);
      bubbles(d, t, 95, 34, 0, 128, 46, 10);
      // it is still going, a long way under us
      coil(d, t, lerp(20, 110, ramp(u, 0, 1.45)), 27, 5 - 2.5 * ramp(u, 0, 1.45), 26, 3, 7);
      d.glow(64, 22, 80, 12 * (1 - ramp(u, 0.3, 0.7)) * (u > 0.3 ? 1 : 0));
      d.enter(s.sub, 64, 1, titleFor(s.sub), u, "rise", 0.012);
      const size = numberFor(s.points);
      gush(d, 64, 24, u - 0.4, 700, 34, 150, 12);
      d.slam(s.points, 64, 14, size, u - 0.32);
      d.shine(s.points, 64, 14, size, ramp(u, 0.75, 1.25));
      d.shake(u - 0.45, 4);
    },
  },

  /** Skill shot: one ping from the boat, and the sea bed answers. */
  sounding: {
    durS: 1.6,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.36;
      const u = t - hit;
      const bob = Math.sin(t * 5);
      // out, and back
      if (u < 0.1) pings(d, 21, 12, t - 0.02, 3, 0.1, 110, 15, 2);
      const back = u > 0 ? 1 - ramp(u, 0.25, 0.9) : 0;
      if (u > 0) pings(d, 21, 36, u, 4, 0.28, 120, 13 - 5 * ramp(u, 0.2, 0.6), 2);
      seabed(d, 7, 32, 6, 5 + 10 * back, 44);
      // what was asleep down there
      if (u > 0) {
        for (let i = 0; i < 9; i++) d.disc(5 + i * 4.3, 31 - 6.5 * Math.sin((i / 8) * Math.PI), 3.6, 3 + 11 * back);
        const lid = ramp(u, 0.45, 0.6);
        if (lid > 0) {
          d.disc(30, 26, 3.4 * lid, 15);
          d.rect(30 + Math.sin(t * 6), 26 - 2.5 * lid, 1, 5 * lid, 0);
          d.glow(30, 26, 12, 7 * lid);
        }
      }
      for (let x = 0; x < 128; x++) {
        const y = 11 + Math.sin(x * 0.16 + t * 4) * 1.1;
        d.rect(x, 0, 1, y, 0);
        d.plot(x, y, 13);
        d.plot(x, y + 1, 6);
      }
      d.stars(t, 97, 9, 0, 0, 6);
      for (let y = 9; y < 32; y++) d.plot(21 + Math.sin(y * 0.3 + t * 5) * 0.6, y + 5, 7, MAX);
      d.carve(art("boat"), 2, -7 + bob, 0);
      d.sprite(art("boat"), 2, -7 + bob);
      if (u > 0) d.glow(21, 30, 74, 13 * (1 - ramp(u, 0, 0.25)));
      dim(d, 40, 128, 4 * ramp(u, 0.05, 0.3));
      award(d, s, u - 0.02, 84, 86);
      d.shake(u, 2, 0.2);
    },
  },

  /** The video mode itself. */
  "sonar-game": {
    durS: 10,
    enter: "iris",
    fps: 60, // the player is playing it
    draw(d, s) {
      const g = s.live as SonarState | undefined;
      if (g) sonar(d, s, g);
    },
  },

  /** What the sweep was worth: `marks` says which were caught, and they
   * show as lights in the diver's glass. */
  contacts: {
    durS: 1.7,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const n = s.marks.reduce<number>((sum, hit) => sum + (hit ? 1 : 0), 0);
      const all = n > 0 && n === s.marks.length;
      const hop = n ? Math.abs(Math.sin(t * (all ? 10 : 7))) * (all ? 3 : 1.5) : 0;
      pings(d, 20, 15, t, all ? 9 : n ? 5 : 2, 0.16, 120, n ? 10 : 5);
      bubbles(d, t, 101, 16, 36, 92, 40, 7);
      dim(d, 38, 128, 3 * ramp(t, 0.2, 0.5));
      const x = 4;
      const y = lerp(30, 1, ease.back(ramp(t, 0, 0.26))) + hop;
      d.carve(art("helmet"), x, y);
      d.sprite(art("helmet"), x, y);
      // the scope in the glass: a light for each catch, as the sweep finds it
      const cy = y + 15;
      const sweep = t * 9;
      for (let j = -6; j <= 6; j++)
        for (let i = -6; i <= 6; i++) {
          if (i * i + j * j > 42) continue;
          const lag = (((sweep - Math.atan2(j, i)) / TAU) % 1 + 1) % 1;
          d.plot(x + 16 + i, cy + j, i * i + j * j < 1 ? 14 : (1 - lag) ** 4 * 13);
        }
      for (let i = 0; i < 3; i++) {
        const a = -2.4 + i * 1.9;
        const lag = (((sweep - a) / TAU) % 1 + 1) % 1;
        const bx = x + 16 + Math.cos(a) * 4;
        const by = cy + Math.sin(a) * 4;
        if (s.marks[i]) d.rect(bx - 1, by - 1, 3, 3, 15 - 3 * lag);
        else d.plot(bx, by, 7 * (1 - lag));
      }
      bubble(d, x + 30 + Math.sin(t * 9), y + 8 - ((t * 30) % 22), 1.8, 11);
      if (all) for (let i = 0; i < 3; i++) gush(d, 52 + i * 34, 20, t - 0.5 - i * 0.16, 720 + i * 50, 14, 90, 11);
      prize(d, s.caption, s.points, t - 0.34, 82, 88);
    },
  },

  /** The dive is over: the chain parts, and the bell goes down past the score
   * and settles on the bottom with its window still lit. */
  gameover: {
    durS: 2.54,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const parts = 0.34;
      const u = t - parts;
      const late = ramp(t, 0.7, 1.1);
      shafts(d, t, 8 * (1 - late) + 2);
      bubbles(d, t, 111, 20, 0, 128, 24, 8);
      if (u < 0) {
        // it jerks on the chain, and a link opens
        const jig = (rnd(Math.floor(t * 45)) - 0.5) * 3 * ramp(t, 0.08, parts);
        bell(d, art, 64 + jig, 5, t);
        d.glow(64 + jig, 2, 12, 15 * ramp(t, 0.16, parts));
      } else if (t < 1.1) {
        const y = 5 + 170 * u * u;
        // what is left of the chain flies up
        for (let i = 0; i < 9; i++) d.plot(64 + 6 * Math.sin(i * 0.7 + t * 30) * ramp(u, 0, 0.1), 3 - i - u * 50, i % 3 ? 11 : 6);
        d.sparks(64, 3, u, 820, 22, 90, 60, 0.5);
        for (let i = 0; i < 5; i++) d.line(54 + i * 5, y - 10 - 60 * u, 54 + i * 5, y - 2, 0, 9);
        gush(d, 64, y + 2, u - 0.05, 840, 22, 60, 13);
        if (y < 32) loose(d, art, 64, y);
      }
      if (t > 0.85) {
        // a long way down by now
        const k = t - 2;
        const y = k < 0 ? lerp(-18, 14, ramp(t, 0.9, 2)) : 14;
        const x = 11 + (k < 0 ? 2 * Math.sin(t * 2.2) : 2 * Math.sin(4.4));
        seabed(d, 90, 32, 3, 3 + 8 * ramp(t, 1.5, 2), 140);
        for (let i = 0; i < 6; i++) bubble(d, x + 3 * Math.sin(t * 5 + i * 1.7), y - 3 - i * 5 - ((t * 20) % 5), (i % 3) * 0.8, 11 - i);
        d.carve(art("bell-small"), x - 6, y);
        d.sprite(art("bell-small"), x - 6, y);
        d.glow(x, y + 7.5, 9, k > 0.1 && k < 0.3 && Math.floor(k * 30) % 2 ? 0 : 8);
        // silt, slow to come down again
        if (k > 0) for (let i = 0; i < 9; i++) d.glow(x + (i - 4) * (2 + 14 * ease.out(ramp(k, 0, 0.5))) * 0.6, 30 - rnd(i) * 8 * ramp(k, 0, 0.4), 7, 8 * (1 - ramp(k, 0.1, 0.9)));
      }
      prize(d, s.caption, s.points, t - 0.72);
    },
  },
};

/** When the dial of the safe stops, and where. */
const CLICKS = [0.16, 0.33, 0.5];
const NUMBERS = ["17", "42", "08"];
/** A picture of the safe's door, to swing. */
const DOOR = new Uint8Array(128 * 32);

/** The door in DOOR, hinged on the right, swung `a` radians towards you: the
 * free edge grows as it comes, and shows how thick it is. */
function hinge(d: Dots, a: number): void {
  const wide = 128 * Math.cos(a);
  const thick = 9 * Math.sin(a);
  const free = 128 - wide;
  const dark = 5 * Math.sin(a);
  for (let x = Math.max(0, Math.floor(free - thick)); x < 128; x++) {
    const from = Math.min(127, Math.floor(((x - free) * 128) / wide));
    const grow = 1 + 0.9 * Math.sin(a) * ((128 - x) / 128);
    for (let y = 0; y < 32; y++) {
      const r = (y - 16) / grow + 16;
      if (x >= free) d.plot(x, y, DOOR[Math.floor(r) * 128 + from] - dark);
      // the edge of it, and the bolts that held it
      else d.plot(x, y, Math.abs(((r + 2) % 10) - 5) < 2 ? 15 : 9 - 4 * ((free - x) / thick));
    }
  }
}

/** Foam torn off something going up fast, from (x, y) to the foot. */
function plume(d: Dots, t: number, x: number, y: number, level: number): void {
  for (let r = Math.max(0, Math.round(y)); r < 32; r++) {
    const down = r - y;
    const half = 7 + down * 0.5 + 3 * Math.sin(r * 0.9 + t * 40);
    for (let c = Math.max(0, Math.round(x - half)); c <= x + half && c < 128; c++) {
      const k = 1 - Math.abs(c - x) / half;
      d.plot(c, r, level * Math.min(1, 0.45 + k) * (0.62 + 0.38 * Math.sin(c * 1.7 + r * 1.1 - t * 55)), MAX);
    }
  }
}

/** Something huge between you and the light, snout at x, heading left: only
 * its back catches anything, and a few lights of its own. */
function shadow(d: Dots, art: Art, t: number, x: number): void {
  const long = 176;
  for (let c = Math.max(0, Math.floor(x)); c < 128; c++) {
    const q = c - x;
    if (q > long) break;
    const mid = 10 + 3 * Math.sin(q * 0.035 - t * 4) * Math.min(1, q / 60);
    const half = 13 * Math.sqrt(Math.min(1, q / 46)) * (1 - 0.8 * ease.inOut(ramp(q, 70, long)));
    // a comb of fins along the back
    const fin = q > 26 && q < 160 ? 5 * (1 - ((q / 13) % 1)) * (1 - ramp(q, 60, 190)) : 0;
    const top = mid - half - fin;
    d.rect(c, top, 1, half * 2 + fin, 0);
    d.plot(c, top, 9);
    if (Math.floor(q) % 13 === 6 && q > 30) d.disc(c, mid + half * 0.35, 1.3, 13);
  }
  d.stamp(art("tail"), x + long + 9, 10 + 3 * Math.sin(long * 0.035 - t * 4), 0.75, -Math.PI / 2, 0, undefined, -15);
  d.disc(x + 15, 7, 2.2, 15);
  d.glow(x + 15, 7, 12, 9);
}

/** One half of a compass needle, lit down one side. */
function needle(d: Dots, x: number, y: number, nx: number, ny: number, length: number, thick: number, level: number): void {
  for (let r = 0; r <= length; r += 0.5) {
    const half = 1.7 * thick * (1 - r / length);
    for (let w = -half; w <= half; w += 0.5) d.plot(x + nx * r - ny * w, y + ny * r + nx * w, w < 0.3 ? level : level * 0.6);
  }
}

/** Sparkles that come and go over a patch of treasure. */
function glints(d: Dots, t: number, seed: number, n: number, x0: number, w: number, y0: number, h: number): void {
  for (let i = 0; i < n; i++) {
    const turn = t * 2.2 + i / n;
    const at = Math.floor(turn) * 17 + i * 5 + seed;
    const size = 3.2 * Math.sin((turn - Math.floor(turn)) * Math.PI);
    const x = x0 + rnd(at) * w;
    const y = y0 + rnd(at + 1) * h;
    d.line(x - size, y, x + size, y, 15);
    d.line(x, y - size, x, y + size, 15);
  }
}

/** One coin of the fountain, thrown up out of the chest again and again. */
function coin(d: Dots, art: Art, u: number, i: number, gain: number): void {
  const every = 1.15;
  const age = u + 0.1 - (i / 24) * every;
  if (age < 0) return;
  const k = age - Math.floor(age / every) * every;
  const way = rnd(i * 3 + Math.floor(age / every) * 7) - 0.5;
  const x = 60 + way * 150 * k;
  const y = 8 - (34 + 30 * rnd(i * 3 + 1)) * k + 88 * k * k;
  if (y > -9 && y < 32) d.sprite(art("coin"), x, y, u * (9 + (i % 5) * 2) + i, undefined, gain - 9);
}

// ─────────────── the video mode ───────────────

/** Dots of water that pass in a second of the sweep. */
const KNOTS = 60;
/** Where a contact is judged: when its leading edge gets here. */
const GATE = 44;
/** How long the instructions stay up. */
const BRIEF_S = 1.9;

function sonar(d: Dots, s: Shot, g: SonarState): void {
  const { t, art } = s;
  // what is left to come, and when the last was judged
  let next = 0;
  while (next < g.results.length && g.results[next] !== null) next++;
  const since = next ? g.at - g.contacts[next - 1] * g.sweepS : -1;
  if (next === g.results.length && since > 0.75) {
    hoist(d, art, g, since - 0.75);
    return;
  }
  const now = g.open;
  const wide = g.window * KNOTS;
  const run = g.at * KNOTS;

  for (let i = 0; i < 20; i++) {
    const x = rnd(i * 2 + 800) * 140 - run * (0.15 + 0.1 * (i % 3));
    d.plot(x - Math.floor(x / 140) * 140 - 6, rnd(i * 2 + 801) * 24, 2 + (i % 3) * 1.5);
  }
  // a ping lights the bottom for a moment
  const echo = Math.max(0, 1 - g.pressed / 0.6);
  seabed(d, run * 0.45 + 300, 27, 9, 4 + 4 * echo, 60);
  seabed(d, run + 300, 28, 4, 8 + 6 * echo, 20);

  // the gate: a curtain of sound exactly as wide as the rules allow
  const level = now ? (g.caught ? 6 : 8 + 3 * Math.sin(t * 40)) : 3;
  for (let x = GATE; x < GATE + wide; x++) d.rect(x, 0, 1, 27, level * (0.55 + 0.45 * Math.abs(((x - GATE) / wide) * 2 - 1)), ADD);
  d.rect(GATE, 0, 1, 27, now ? 15 : 10);
  d.rect(GATE + wide, 0, 1, 27, now ? 15 : 7);

  // the bell, and every ping the player has sent
  const bob = Math.sin(t * 2.4);
  if (g.pressed < 1.2) pings(d, 24, 12, g.pressed, 2, 0.07, 190, g.caught || since >= 0 && since < 0.3 ? 14 : 9);

  for (let i = 0; i < g.contacts.length; i++) {
    const away = g.contacts[i] * g.sweepS - g.at;
    let x = GATE + 7 + away * KNOTS;
    if (x > 136 || x < -9) continue;
    const held = g.results[i] === true || (i === next && g.caught);
    let y = 16 + 2 * Math.sin(t * 3 + i * 2);
    let gain = -4;
    if (i === next && now) gain = 2;
    if (g.results[i] === false) gain = -8;
    if (g.results[i]) {
      // hooked: up it goes
      x = GATE + 7 - 4 * ramp(-away, 0, 0.3);
      y -= 120 * Math.max(0, -away - 0.08) ** 2 + 12 * ramp(-away, 0, 0.2);
      chain(d, x, -2, x, y - 7, -away * 60, 12);
      gain = 3;
    }
    d.carve(art("salvage"), x - 7, y - 7, i);
    d.sprite(art("salvage"), x - 7, y - 7, i, undefined, gain);
    if (held) for (let side = -1; side <= 1; side += 2) {
      // brackets: it is yours
      d.rect(x + side * 10 - 0.5, y - 9, 1, 19, 15);
      d.rect(x + side * 9 - 0.5, y - 9, 1, 1, 15);
      d.rect(x + side * 9 - 0.5, y + 9, 1, 1, 15);
    }
  }
  bell(d, art, 17, -4 + bob, t);

  // the tally along the foot
  d.rect(0, 27, 128, 5, 0);
  d.print("SONAR SWEEP", 2, 27, STYLE.tinyDim);
  for (let i = 0; i < g.results.length; i++) {
    const x = 98 + i * 11;
    if (g.results[i] === null) d.box(x, 28, 4, 3, 5);
    else if (g.results[i]) {
      d.disc(x + 1.5, 29, 2, 15);
      d.glow(x + 1.5, 29, 5, 6);
    } else d.line(x, 28, x + 3, 31, 7);
  }

  if (now && !g.caught) {
    d.printC("FLIP!", 99, 2 - Math.abs(Math.sin(t * 24)) * 2, Math.floor(t * 20) % 2 ? STYLE.hot : STYLE.title);
  } else if (since >= 0 && since < 0.7 && t > BRIEF_S) {
    if (g.results[next - 1]) {
      d.ring(GATE, 14, 8 + since * 130, 2, 13 * (1 - since / 0.6), MAX);
      d.slam("CONTACT", 98, 2, STYLE.bold, since);
    } else d.slam("LOST", 98, 2, STYLE.boldDim, since);
  }

  const brief = 1 - ease.inOut(ramp(t, BRIEF_S, BRIEF_S + 0.3));
  if (brief > 0) {
    const y = lerp(-12, 1, brief);
    d.rect(34, 0, 94, y + 10, 0);
    const style = lineFor(s.caption, 90);
    d.printC(s.caption, 82, y, style);
    d.rect(0, lerp(33, 22, brief), 128, 10, 0);
    d.printC(s.sub, 64, lerp(34, 24, brief), fit(s.sub, 126, INSTRUCTIONS));
  }
}

/** All three are judged: what was caught comes up on its hooks, and is counted
 * as it lands. */
function hoist(d: Dots, art: Art, g: SonarState, u: number): void {
  const hits = g.results.reduce<number>((n, r) => n + (r ? 1 : 0), 0);
  shafts(d, g.at, 3 + 5 * ramp(u, 0, 2.2));
  d.streaks(g.at, 131, 14, Math.PI / 2, 90, 7, 6);
  bubbles(d, g.at, 133, 14, 0, 128, 26, 7);
  let won = 0;
  let last = -1;
  for (let i = 0; i < g.results.length; i++) {
    const k = u - 0.1 - i * 0.45;
    const x = 12 + i * 25 + Math.sin(g.at * 2.6 + i * 1.3) * 1.5;
    const y = lerp(44, 15, ease.back(ramp(k, 0, 0.42)));
    chain(d, 12 + i * 25, -2, x, y, y, g.results[i] ? 11 : 6);
    if (g.results[i]) {
      d.carve(art("salvage"), x - 7, y, i);
      d.sprite(art("salvage"), x - 7, y, i);
      if (k > 0.3) {
        won++;
        last = 0.4 + i * 0.45;
        d.glow(x, y + 7, 22, 12 * (1 - ramp(k, 0.3, 0.6)));
      }
    } else {
      // an empty hook
      d.ring(x, y + 3, 3, 1.2, 9);
      d.rect(x - 4, y - 1, 4, 4, 0);
    }
  }
  const title = hits ? "HAUL" : "NOTHING";
  d.enter(title, 102, hits ? 1 : 11, titleFor(title, 52), u, "drop", 0.05);
  if (!won) return;
  const shown = fmtScore((g.points * won) / hits);
  const size = numberFor(shown, 52);
  d.slam(shown, 102, 17 + Math.floor((12 - size.font.h) / 2), size, u - last);
}

const INSTRUCTIONS = [STYLE.small, STYLE.tiny];
/** Black letters, for a lit lamp. */
const INK = { ...STYLE.small, shade: 0, halo: 0 };

const book: SceneBook = {
  scenes,
  /** Long light from a long way up, a bell going down through it, and now and
   * then something bigger. In the wizard mode, the eye, round the seconds. */
  ambient(d, t, art, mode) {
    if (mode) {
      // the seconds sit in the black of the pupil
      const look = 1.5 * Math.sin(t * 0.9);
      d.stamp(art("iris"), 114 + look, 10, 1.6);
      for (let y = 0; y < 32; y++) {
        const q = (y - 10) / 24;
        d.rect(114 - 15 * (1 - q * q), y, 30 * (1 - q * q), 1, 0);
      }
      d.fade(0.34 + 0.05 * Math.sin(t * 3));
      bubbles(d, t, 5, 9, 0, 88, 9, 3);
      return;
    }
    const lap = t * 2.4 + 22;
    const trip = Math.floor(lap / 66);
    // down one side and then the other, clear of a seven-figure score
    const pass = (t + 24) % 40;
    if (pass < 16) coil(d, t * 0.35, 150 - pass * 24, 13, 9, 36, 4, 13);
    else bell(d, art, (trip % 2 ? 117 : 10) + 2 * Math.sin(t * 0.7), lap - trip * 66 - 32, t * 0.5);
    d.fade(0.27);
    shafts(d, t * 0.5, 3.4);
    bubbles(d, t, 5, 12, 0, 128, 8, 3.4);
  },
  attract: [
    ["motherlode", { caption: "THE MOTHERLODE", value: rules.diveBell.hauls[3].points }],
    ["leviathan", { caption: "LEVIATHAN", sub: `ALL SCORES ×${rules.leviathan.scoreFactor}` }],
    ["bite", { caption: "JACKPOT", value: rules.leviathan.currentValue * rules.leviathan.scoreFactor }],
    ["hatch", { caption: "BALLAST", sub: "BLOWN" }],
  ],
};
export default book;
