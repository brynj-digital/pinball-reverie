import type { PaneState } from "../../../game/glasshouse";
import type { SceneBook, SceneDef, Shot } from "../book";
import {
  CLEAR, MAX, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, ramp, rnd, titleFor, widthOf, type Blend, type Dots, type Sprite,
} from "../Dots";
import { award, prize, steelBall } from "../shared";
import rules from "../../../../design/tables/glasshouse/rules.json";

/**
 * Glasshouse on the display: the garden after dark, its flowers, its moths and
 * the lamps they fly to. Sprites are in design/dmd-scenes/glasshouse.svg;
 * flowers are drawn petal by petal in code, so that they can open.
 */

const TAU = Math.PI * 2;

// ─────────────── flowers ───────────────

/** Half the width of a petal from base to tip: full past the middle, pointed. */
const PETAL = Float32Array.from({ length: 65 }, (_, i) => {
  const u = i / 64;
  return u < 0.58 ? 0.32 + 0.68 * Math.sin((u / 0.58) * (Math.PI / 2)) : Math.cos(((u - 0.58) / 0.42) * (Math.PI / 2)) ** 0.8;
});

/** One petal from its base to its tip, `w` dots wide each side of the vein,
 * lit from the top left and edged in shadow so that petals part. Nothing
 * nearer the base than `start` (0 to 1) is drawn: others will cover it. */
function petal(d: Dots, x0: number, y0: number, x1: number, y1: number, w: number, level: number, start = 0): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1 || w <= 0) return;
  const ux = dx / len;
  const uy = dy / len;
  const lean = 0.6 * uy - 0.8 * ux;
  const base = start * len;
  const { grid } = d;
  const top = Math.max(0, Math.floor(Math.min(y0, y1) - w));
  const bottom = Math.min(31, Math.ceil(Math.max(y0, y1) + w));
  const left = Math.max(0, Math.floor(Math.min(x0, x1) - w));
  const right = Math.min(127, Math.ceil(Math.max(x0, x1) + w));
  for (let y = top; y <= bottom; y++) {
    // only the run of this row that can be inside it: big petals are most of
    // what a scene costs
    const py = y - y0;
    let from = left;
    let to = right;
    if (ux > 1e-4) {
      from = Math.max(from, x0 + (base - py * uy) / ux);
      to = Math.min(to, x0 + (len - py * uy) / ux);
    } else if (ux < -1e-4) {
      from = Math.max(from, x0 + (len - py * uy) / ux);
      to = Math.min(to, x0 + (base - py * uy) / ux);
    }
    if (uy > 1e-4) {
      from = Math.max(from, x0 + (py * ux - w) / uy);
      to = Math.min(to, x0 + (py * ux + w) / uy);
    } else if (uy < -1e-4) {
      from = Math.max(from, x0 + (py * ux + w) / uy);
      to = Math.min(to, x0 + (py * ux - w) / uy);
    }
    for (let x = Math.ceil(from); x <= to; x++) {
      const u = ((x - x0) * ux + py * uy) / len;
      if (u < start || u > 1) continue;
      const across = py * ux - (x - x0) * uy;
      const half = Math.max(0.5, w * PETAL[(u * 64) | 0]);
      const q = across / half;
      if (q > 1 || q < -1) continue;
      const rim = (1 - Math.abs(q)) * half;
      let v = 0.5 + 0.5 * u + 0.28 * q * lean;
      if (rim < 0.9 && w > 2) v = 0.16;
      else if (w > 3 && across < 0.5 && across > -0.5 && u < 0.8) v = 0.4 + 0.4 * u;
      // whole levels: a dither would only roughen something this small
      v = v * level + 0.5;
      grid[y * 128 + x] = v > 15 ? 15 : v;
    }
  }
}

/** Petals in a ring, how far out it reaches, how wide they are, how bright, and
 * how much of each the next ring hides once the flower is open. */
const RINGS = [
  [9, 1, 0.19, 0.66, 0.32],
  [8, 0.74, 0.18, 0.84, 0.24],
  [6, 0.46, 0.15, 1, 0],
] as const;
/** Blooms too small for all that: fewer petals, and rounder. */
const SMALL_RINGS = [
  [8, 1, 0.26, 0.74, 0.3],
  [5, 0.6, 0.25, 1, 0],
] as const;
const TINY_RINGS = [[6, 1, 0.34, 0.9, 0]] as const;

/**
 * A night bloom about (cx, cy), petals `size` dots long. `squash` is how far it
 * faces us: 1 full on, 0.4 from the side. `open` runs 0 (a bud) to 1, and the
 * petals go one after another.
 */
function flower(
  d: Dots, cx: number, cy: number, size: number, squash: number, open: number, turn: number, level: number,
): void {
  const rings = size < 18 ? TINY_RINGS : size < 26 ? SMALL_RINGS : RINGS;
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const n = ring[0];
    for (let j = 0; j < n; j++) {
      // from the back to the front
      const i = (j & 1 ? 1 : -1) * ((j + 1) >> 1);
      const a = -Math.PI / 2 + ((i + r * 0.5) * TAU) / n + turn;
      const k = ease.back(clamp01(open * 2.6 - 0.7 * r - (j / n) * 0.9));
      const len = size * ring[1];
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      petal(
        d,
        cx + cos * size * 0.05, cy + sin * size * 0.05 * squash,
        cx + cos * len * lerp(0.2, 1, k), cy + lerp(-len * 0.8, sin * len * squash, k),
        size * ring[2] * lerp(0.7, 0.62 + 0.38 * Math.max(Math.abs(sin), squash), k),
        level * ring[3], open < 1 ? 0 : ring[4],
      );
    }
  }
  const heart = ramp(open, 0.55, 1);
  if (heart <= 0) return;
  if (size < 18) {
    d.disc(cx, cy, size * 0.27 * heart, level * 0.15);
    d.disc(cx, cy, size * 0.17 * heart, level * 1.2);
    return;
  }
  const long = size * 0.34 * heart;
  const n = size < 26 ? 3 : 9;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * (n > 3 ? 0.34 : 0.7) + turn * 0.3;
    const x = cx + Math.cos(a) * long * (1 + 0.3 * (i & 1));
    const y = cy + Math.sin(a) * long * (0.75 + 0.35 * (i & 1)) * (0.5 + squash * 0.5);
    d.line(cx, cy, x, y, level * 0.5, level * 0.85, MAX);
    d.disc(x, y, size > 34 ? 1.3 : 0.7, level);
  }
  d.disc(cx, cy, size < 26 ? 1.3 : size * 0.07, level);
}

/** A bloom on its stem, `lean` dots off true at the head. */
function stem(d: Dots, x: number, h: number, lean: number, open: number, size: number, level: number, t: number): void {
  const hx = x + lean;
  const hy = 31 - h + Math.abs(lean) * 0.35;
  const mx = x + lean * 0.3;
  const my = 31 - h * 0.45;
  d.limb(x, 33, 1.3, mx, my, 1, level * 0.45);
  d.limb(mx, my, 1, hx, hy, 0.8, level * 0.6);
  petal(d, x, 31, x - 9 - Math.sin(t * 2 + x) * 0.8, 24, 2.6, level * 0.5);
  petal(d, x, 30, x + 9 + Math.sin(t * 2.3 + x) * 0.8, 22, 2.6, level * 0.4);
  flower(d, hx, hy, size, 0.66, open, 0, level);
}

/** The orchid, petal by petal about its throat: `open` 0 to 1. `gain` below 0
 * dims it. */
function orchid(d: Dots, art: Shot["art"], cx: number, cy: number, size: number, open: number, gain = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = ease.back(ramp(open, i * 0.08, 0.5 + i * 0.08));
    const a = (i === 0 ? 0 : i === 1 ? -2.25 : 2.25) * lerp(0.2, 1, k);
    const s = size * lerp(0.35, 1, k);
    d.stamp(art("sepal"), cx + Math.sin(a) * 11 * s, cy - Math.cos(a) * 11 * s, s, a, 0, 0, gain - 1);
  }
  for (let side = -1; side <= 1; side += 2) {
    const k = ease.back(ramp(open, 0.3 + side * 0.06, 0.8 + side * 0.06));
    const s = size * lerp(0.2, 1, k);
    const a = side * lerp(-1.2, -0.16, k);
    d.stamp(art("petal"), cx + side * Math.cos(a) * 13 * s, cy + side * Math.sin(a) * 13 * s, s, side > 0 ? a : Math.PI + a, 0, 0, gain);
  }
  const k = ease.back(ramp(open, 0.55, 1));
  d.stamp(art("lip"), cx, cy + 6 * size * k, size * lerp(0.2, 1, k), 0, 0, 0, gain);
}

// ─────────────── moths ───────────────

/** What is left of a wing's own levels when it is seen against a light. */
const AGAINST_LIGHT = 0.62;

/**
 * A moth seen from above, wings beating with `beat` (radians), turned by
 * `tilt`. `half` is its right half with the body in the first column. `tone`
 * below 1 darkens the wings but leaves their eyes and edges alight: a moth in
 * front of a lamp keeps its pattern.
 */
function moth(d: Dots, half: Sprite, cx: number, cy: number, scale: number, beat: number, tilt = 0, gain = 0, tone = 1): void {
  if (!half.w || scale <= 0) return;
  const { w, h } = half;
  const { grid } = d;
  const src = half.frames[0];
  const wing = Math.sin(beat) * 1.15;
  const narrow = Math.max(0.24, Math.cos(wing));
  const lift = Math.sin(wing) * 0.42;
  const cos = Math.cos(tilt) / scale;
  const sin = Math.sin(tilt) / scale;
  // the near wing catches more light than the far one
  const shade = wing > 0 ? 1 : 2;
  const near = Math.round(gain + shade * 0.5);
  const far = Math.round(gain - shade * 0.5);
  // the box the folded wings fill, turned
  const long = w * narrow * scale;
  const tall = (h / 2 + w * narrow * Math.abs(lift)) * scale;
  const reachX = Math.abs(Math.cos(tilt)) * long + Math.abs(Math.sin(tilt)) * tall + 1;
  const reachY = Math.abs(Math.sin(tilt)) * long + Math.abs(Math.cos(tilt)) * tall + 1;
  const y1 = Math.min(31, Math.ceil(cy + reachY));
  const x1 = Math.min(127, Math.ceil(cx + reachX));
  for (let y = Math.max(0, Math.floor(cy - reachY)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - reachX)); x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const lx = dx * cos + dy * sin;
      const side = lx < 0 ? -lx : lx;
      const c = Math.floor(side / narrow + 0.5);
      if (c >= w) continue;
      const r = Math.floor(dy * cos - dx * sin + side * lift + h / 2);
      if (r < 0 || r >= h) continue;
      let v = src[r * w + c];
      if (v === CLEAR) continue;
      // straight into the grid in whole levels: a swarm is thousands of dots
      if (tone < 1) v = v > 13 ? v : Math.floor(v * tone);
      else v += lx < 0 ? near : far;
      grid[y * 128 + x] = v < 0 ? 0 : v > 15 ? 15 : v;
    }
}

/** A moth `span` dots from body to wing tip, from the drawing that suits. */
function flyer(
  d: Dots, art: Shot["art"], cx: number, cy: number, span: number, beat: number, tilt = 0, gain = 0, tone = 1,
): void {
  if (span < 7) moth(d, art("mote"), cx, cy, span / 6, beat, tilt, gain, tone);
  else if (span < 16) moth(d, art("moth"), cx, cy, span / 10, beat, tilt, gain, tone);
  else {
    const scale = span / 44;
    moth(d, art("wing"), cx, cy, scale, beat, tilt, gain, tone);
    d.stamp(art("body"), cx, cy, scale * 1.1, tilt, 0, 0, tone < 1 ? -9 : gain);
  }
}

/** A moth come to rest, head up and to the left, or to the right if `flip`.
 * It opens and half shuts its wings. */
function resting(d: Dots, art: Shot["art"], cx: number, cy: number, t: number, flip = false, gain = 0): void {
  const s = art("perch");
  d.sprite(s, cx - s.w / 2, cy - s.h / 2, Math.sin(t * 7) > 0.5 ? 1 : 0, 0, gain, flip);
}

/** The great moth: patterned wings on a furred body. */
function greatMoth(d: Dots, art: Shot["art"], cx: number, cy: number, scale: number, beat: number, gain = 0): void {
  moth(d, art("wing"), cx, cy + 1.5 * scale, scale, beat, 0, gain);
  d.stamp(art("body"), cx, cy + Math.sin(beat) * 0.8, scale, 0, 0, 0, gain);
}

// ─────────────── the house ───────────────

/** Columns `from` to `to` of a sprite: windows that light one after another. */
function part(d: Dots, s: Sprite, x: number, y: number, frame: number, from: number, to: number): void {
  const { grid } = d;
  const src = s.frames[frame] ?? s.frames[0];
  const ox = Math.round(x);
  const c0 = Math.max(0, -ox, Math.floor(from));
  const c1 = Math.min(s.w, 128 - ox, to);
  for (let r = 0; r < s.h && y + r < 32; r++)
    for (let c = c0; c < c1; c++) {
      const v = src[r * s.w + c];
      if (v !== CLEAR) grid[(y + r) * 128 + ox + c] = v;
    }
}

/** The glasshouse on its lawn with the first `lit` columns of windows alight,
 * `ox` dots right of the middle. `apart` is how far the halves of the dome have
 * been forced, 0 when shut. */
function glasshouse(d: Dots, art: Shot["art"], lit: number, apart = 0, glow = 0, ox = 0): void {
  if (apart < 1) {
    d.rect(48 + ox, 15, 32, 3, 3 + glow);
    for (let side = -1; side <= 1; side += 2) {
      const half = side < 0 ? art("dome-left") : art("dome-right");
      const u = ease.out(clamp01(apart));
      if (!u) d.sprite(half, (side < 0 ? 36 : 64) + ox, -3, 0, 0, glow);
      else d.stamp(half, 64 + ox + side * (14 + 46 * u), 7 - 20 * Math.sin(u * 2.2) + 30 * u * u, 1, side * u * 1.9, 0, 0, glow);
    }
  }
  d.sprite(art("house"), ox, 16, 0);
  if (lit > 0) part(d, art("house"), ox, 16, 1, 0, lit);
}

/** Warm fog: slow overlapping puffs along a line. */
function fog(d: Dots, x0: number, x1: number, y: number, n: number, r: number, t: number, level: number): void {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    d.glow(
      lerp(x0, x1, u) + 5 * Math.sin(t * 1.3 + i * 2.1),
      y + 5 * Math.sin(t * 0.9 + i * 1.7),
      r * (0.75 + 0.5 * rnd(i + 11)), level,
    );
  }
}

/** Dust in the air: pollen, or the scales off a wing. */
function pollen(d: Dots, t: number, seed: number, n: number, level: number, fall = 9): void {
  for (let i = 0; i < n; i++) {
    const y = rnd(seed + i * 2) * 36 + t * fall * (0.5 + rnd(seed + i));
    const x = rnd(seed + i * 2 + 1) * 136 + 4 * Math.sin(t * 1.7 + i);
    d.plot(x - 4, y - Math.floor(y / 36) * 36 - 2, level * (0.5 + 0.5 * Math.sin(t * 5 + i * 2.3)), MAX);
  }
}

/** A palm frond from its root out along `angle`, blades hanging either side.
 * With `SUB` it is a shadow. */
function frond(d: Dots, x: number, y: number, angle: number, length: number, level: number, blend: Blend = MAX): void {
  let px = x;
  let py = y;
  for (let i = 1; i <= 10; i++) {
    const u = i / 10;
    const a = angle + u * u * (Math.cos(angle) >= 0 ? 0.9 : -0.9);
    const nx = px + (Math.cos(a) * length) / 10;
    const ny = py + (Math.sin(a) * length) / 10;
    const blade = length * 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12));
    d.line(nx, ny, nx + Math.cos(a + 1) * blade, ny + Math.sin(a + 1) * blade, level * 0.75, level * 0.35, blend);
    d.line(nx, ny, nx + Math.cos(a - 1) * blade, ny + Math.sin(a - 1) * blade, level, level * 0.5, blend);
    d.line(px, py, nx, ny, level, level, blend);
    px = nx;
    py = ny;
  }
}

/** Darken what the words will stand on, softly at both ends. */
function shade(d: Dots, cx: number, room: number, by: number): void {
  if (by <= 0) return;
  const x0 = cx - room / 2 - 10;
  const x1 = cx + room / 2 + 10;
  for (let x = Math.max(0, x0); x < Math.min(128, x1); x++) d.rect(x, 0, 1, 32, by * Math.min(1, (x - x0) / 12, (x1 - x) / 12), SUB);
}

/** A prize whose caption makes way for `sub` at `at` seconds, once the points
 * have been read: what was won, then what it adds up to. */
function prizeThen(d: Dots, s: Shot, t: number, at: number, cx: number, room: number): void {
  if (!s.sub || !s.points || t < at) {
    prize(d, s.caption, s.points, t, cx, room);
    return;
  }
  prize(d, "", s.points, t, cx, room);
  const style = lineFor(s.sub, room);
  d.slam(s.sub, cx, 2, style, t - at);
  d.shine(s.sub, cx, 2, style, ramp(t - at, 0.25, 0.6));
}

// ─────────────── LIGHTS OUT ───────────────

/** How long the orchid's award stands beside the first pane to call. */
const OPENING_S = 0.95;
/** Bulbs on the string: they go out as a cue runs down. */
const BULBS = 9;
const GAME_LINES = [STYLE.small, STYLE.tiny];
const AWARD_SIZES = [STYLE.points, STYLE.small, STYLE.tiny];

/** One window of the house. In the moonlit one all the glass is alight behind
 * its bars, with the moon small and high at the left, or the right if `east`. */
function pane(d: Dots, art: Shot["art"], x: number, y: number, moonlit: boolean, t: number, frame = 0, east = false): void {
  for (let r = 1; r < 27; r++) {
    // the arch of the window, a dot inside its frame
    const inset = r < 12 ? Math.round(20 - 19 * Math.sqrt(1 - ((12 - r) / 12) ** 2)) : 1;
    d.rect(x + inset, y + r, 42 - inset * 2, 1, moonlit ? lerp(9, 6, r / 27) : 1);
  }
  if (moonlit) {
    d.glow(x + (east ? 31 : 11), y + 11, 13, 3);
    d.disc(x + (east ? 31 : 11), y + 11, 4.4, 15);
  } else for (let i = 0; i < 4; i++) d.plot(x + 6 + rnd(x + i) * 30, y + 6 + rnd(x + i + 9) * 18, 3 + 2 * Math.sin(t * 2 + i), MAX);
  d.sprite(art("window"), x, y, moonlit ? 1 : 0, 0, frame);
}

/** Where a moth settles in a pane: across from the moon. */
const settleX = (x: number, east: boolean): number => x + (east ? 15 : 27);

const PANE_X = [1, 85];

const lightsOut: SceneDef = {
  durS: 7,
  enter: "flash",
  fps: 60, // the player is steering it
  draw(d, s) {
    const g = s.live as PaneState | undefined;
    if (!g) return;
    const { t, art } = s;
    const left = g.every - g.t;
    const lit = g.side === "left" ? 0 : 1;
    const called = g.call === null ? -1 : g.call === "left" ? 0 : 1;
    const alive = Math.ceil((left / g.every) * BULBS);
    // the first pane can be called from the first picture, so the award stands
    // beside it and not before it
    const opening = t < OPENING_S && g.cue === 0;
    // the room: as light as the bulbs that are left
    d.glow(64, 2, 46, (alive / BULBS) * 6);
    d.sprite(art("bed"), 0, 20, 0, 0, -1 + (alive / BULBS) * 2);
    // moonlight falls into the room from the pane to call
    d.beam(PANE_X[lit] + 21, 6, lit ? 2.62 : 0.52, 0.16, 64, 7, 1, MAX);
    for (let i = 0; i < 2; i++) {
      if (opening && i !== lit) continue;
      const on = called === i;
      pane(d, art, PANE_X[i], 0, i === lit, t, i === lit ? 1 : on ? 5 : -2, i === 1);
      if (on) {
        // called: this is what will be judged, from the frame it was called
        const x = PANE_X[i] - 1;
        const level = i === lit ? 15 : 8;
        for (let c = 0; c < 2; c++) {
          d.rect(x + c * 41, 6, 3, 20, level);
          d.rect(x + 1 + c * 32, 25, 10, 2, level);
        }
      }
    }
    if (opening) {
      // what the top of the ladder paid
      const u = t - 0.24;
      const size = fit(s.points, 80, AWARD_SIZES);
      if (u < 0.12) orchid(d, art, 87, 11, 0.95 + 0.4 * t, 0.5 + ramp(t, 0, 0.15), -15 * ramp(u, 0, 0.12));
      if (u > 0) d.printC("THE ORCHID", 87, 1, lineFor("THE ORCHID", 80));
      d.slam(s.points, 87, 11, size, u);
      d.shine(s.points, 87, 11, size, ramp(u, 0.25, 0.65));
    } else {
      // the string of bulbs: when the last goes, the pane is judged
      for (let i = 0; i < BULBS; i++) {
        const x = 46 + i * 4.5;
        const y = 1 + 3.2 * (1 - ((i - (BULBS - 1) / 2) / ((BULBS - 1) / 2)) ** 2);
        const on = i < alive;
        if (i) d.line(x - 4.5, y - 0.5, x, y - 0.5, 2, 2);
        d.disc(x, y + 1, 1.2, on ? 15 : 3);
        if (on) d.glow(x, y + 1, 5, left < 0.5 ? 9 : 5);
      }
    }
    // the moth goes where it is sent, and settles if it was sent to the moon
    const from = g.was === null ? 64 : settleX(PANE_X[g.was === "left" ? 0 : 1], g.was === "right");
    const to = called < 0 ? 64 : settleX(PANE_X[called], called === 1);
    const fly = ease.out(ramp(g.moved, 0, 0.16));
    if (called === lit && fly > 0.95) resting(d, art, to, 13, t, called === 1);
    else if (called >= 0 || !opening) {
      const x = lerp(from, to, fly);
      const y = called < 0 ? 17 + Math.sin(t * 5) * 1.5 : 14 + Math.sin(t * 7) * 0.8;
      moth(d, art("moth"), x, y, 1.35, t * (called < 0 ? 17 : 24), (to - from) * 0.012 * (1 - fly));
    }
    if (called < 0 && !opening) {
      // nothing called yet: arrows run from the moth to the moon
      const dir = lit ? 1 : -1;
      for (let i = 0; i < 2; i++) {
        const bright = Math.floor(t * 7) % 3 === i ? 15 : 7;
        const ax = 64 + dir * (14 + i * 5);
        for (let k = -3; k <= 3; k++) d.rect(ax - dir * Math.abs(k), 17 + k, 2, 1, bright);
      }
    }
    // the foot of the panel: what to do until it has been done once
    const learnt = g.cue > 0 || called === lit;
    d.rect(0, learnt ? 27 : 24, 128, 8, 0);
    if (!learnt) d.printC(s.sub, 64, 25, fit(s.sub, 126, GAME_LINES));
    else {
      d.print(s.caption, 2, 27, STYLE.tinyDim);
      for (let i = 0; i < g.results.length; i++) {
        const px = 103 + i * 9;
        if (g.results[i]) d.disc(px + 2, 29, 2, 15);
        else if (g.results[i] === null) d.ring(px + 2, 29, 2, 1, i === g.cue ? 10 : 5);
        else {
          d.line(px, 27, px + 4, 31, 7);
          d.line(px + 4, 27, px, 31, 7);
        }
      }
    }
    // the one before this, said over the window it was in
    if (g.cue > 0 && g.t < 0.75) {
      const was = lit ? 0 : 1;
      const hit = g.results[g.cue - 1];
      const wx = PANE_X[was] + 21;
      if (hit) {
        d.ring(wx, 14, 8 + g.t * 90, 3, 14 * (1 - g.t / 0.4), MAX);
        d.sparks(wx, 14, g.t, 70 + g.cue, 18, 90, 50, 0.6);
        d.slam("CALLED", wx, 9, STYLE.bold, g.t);
      } else d.slam("MISSED", wx, 9, STYLE.boldDim, g.t);
    }
  },
};

// ─────────────── the gallery's stained glass ───────────────

/** How deep each dot looks down the gallery, and which way round it lies:
 * worked out once. */
const AISLE_X = 29;
const AISLE_Y = 19;
const AISLE_DEPTH = Float32Array.from({ length: 4096 }, (_, i) => {
  const x = (i % 128) - AISLE_X;
  const y = (Math.floor(i / 128) - AISLE_Y) * 1.35;
  return 26 / Math.max(1.5, Math.sqrt(x * x + y * y));
});
const AISLE_TURN = Float32Array.from({ length: 4096 }, (_, i) =>
  ((Math.atan2((Math.floor(i / 128) - AISLE_Y) * 1.35, (i % 128) - AISLE_X) / TAU + 1) % 1) * 14,
);

/** Running down a vault of coloured panes, `along` bays in. */
function aisle(d: Dots, along: number, level: number): void {
  const { grid } = d;
  for (let i = 0; i < 4096; i++) {
    const deep = AISLE_DEPTH[i];
    // too far off to tell one pane from the next: only the light at the end
    const far = clamp01((deep - 3.2) / 3);
    if (far === 1) {
      grid[i] = 15;
      continue;
    }
    const z = deep * 1.5 + along;
    const a = AISLE_TURN[i];
    const bay = Math.floor(z) + 900;
    const rib = Math.floor(a);
    // leading round each pane, finer with distance
    const near = Math.min(0.24, 0.05 + deep * 0.035);
    if (!far && (z + 900 - bay < near * 1.3 || a - rib < near * 0.7)) continue;
    const tone = ((bay * 7 + rib * 5 + ((bay * rib) & 3)) % 5) * 0.17 + 0.25;
    const v = lerp(level * tone * Math.min(1, 0.45 + deep * 0.22), 15, far * far);
    grid[i] = v > 15 ? 15 : v;
  }
}

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: one great flower opens until it fills the panel, and the name
   * stands in its light. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const open = ramp(t, 0.05, 1.25);
      const grow = ease.out(ramp(t, 0, 1.3));
      const dusk = ramp(t, 1.15, 1.5);
      d.stars(t, 3, 30, -2, 0, 8 * (1 - open));
      d.glow(64, 20, 70, 6 * open * (1 - dusk));
      flower(d, 64, lerp(27, 19, grow), lerp(20, 68, grow) + 2 * Math.sin(t * 1.2), 0.42, open, 0.05 * Math.sin(t * 0.9), lerp(15, 5.6, dusk));
      if (t > 1.1) pollen(d, t, 20, 26, 9, -7);
      const u = t - 1.15;
      d.flash(13 * (1 - ramp(u, 0, 0.16)) * (u > 0 ? 1 : 0));
      if (u > 0) {
        // two moths go round the name, dark where they pass behind it
        for (let i = 0; i < 2; i++) {
          const a = u * 1.9 + i * Math.PI;
          const clear = ramp(Math.abs(Math.cos(a)), 0.72, 0.9);
          flyer(d, art, 64 + Math.cos(a) * 54, 15 + Math.sin(a) * 11, 12 + Math.sin(a) * 2.5, t * 15 + i, -Math.sin(a) * 0.5, lerp(-14, 0, clear));
        }
        d.enter(s.caption, 64, 6, STYLE.title, u, "rise", 0.045);
        d.shine(s.caption, 64, 6, STYLE.title, ramp(u, 0.85, 1.3));
        d.shine(s.caption, 64, 6, STYLE.title, ramp(u, 2.1, 2.55));
        d.enter("PINBALL REVERIE", 64, 24, STYLE.tiny, u - 0.6, "type", 0.025);
      }
    },
  },

  /** A lap of the walkway under the roof: the stained glass rushes past. */
  gallery: {
    durS: 1.35,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      const run = t * 7 + 2 * ease.in(ramp(t, 0, 0.4));
      aisle(d, -run, 19 - 9 * ramp(t, 0.3, 0.5));
      d.glow(AISLE_X, AISLE_Y, 22, 11);
      // the ball runs on ahead, then back past us
      const far = ramp(t, 0.02, 0.3);
      const r = lerp(13, 4, ease.out(far));
      const sway = Math.sin(t * 7);
      const x = lerp(8, AISLE_X, ease.out(far)) + sway * 7;
      const y = lerp(24, AISLE_Y + 4, ease.out(far));
      d.disc(x, y, r + 1.5, 1);
      steelBall(d, x, y, r);
      shade(d, 90, 70, 6 * ramp(t, 0.26, 0.4));
      award(d, s, t - 0.3, 84, 86);
    },
  },

  /** M-O-T-H: a great moth beats up out of the dark, right at us. */
  moth: {
    durS: 1.75,
    enter: "dissolve", // not an iris: no winged shape inside a bright ring
    draw(d, s) {
      const { t, art } = s;
      const near = ease.out(ramp(t, 0, 0.34));
      const aside = ease.inOut(ramp(t, 0.5, 0.72));
      const cx = lerp(64, 29, aside);
      const beat = t * lerp(20, 9, ramp(t, 0.3, 0.8)) + 1;
      d.glow(cx, 16, 60, 7 * near);
      // the scales knocked off its wings
      d.sparks(cx, 16, t - 0.3, 120, 26, 70, 24, 1.1, 10);
      pollen(d, t, 60, 22, 8, 14);
      greatMoth(d, art, cx, 16 + Math.sin(beat) * 1.2, lerp(0.15, 1.02, near) - 0.2 * aside + 0.5 * Math.exp(-(((t - 0.36) / 0.07) ** 2)), beat);
      d.shake(t - 0.36, 3);
      award(d, s, t - 0.66, 96, 62);
    },
  },

  /** Skill shot: the night watchman goes by on his round, and his lantern
   * swings its light along the glass. `sub` is the moth it brings with it. */
  "night-shift": {
    durS: 2.1,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const step = Math.floor(t * 7) & 3;
      const x = Math.round(lerp(-36, 6, ease.out(ramp(t, 0, 0.42))));
      const y = step === 2 ? 1 : 2;
      const handX = x + 26;
      const handY = y + 11;
      const swing = 0.4 * Math.sin(t * 6);
      const lx = handX + Math.sin(swing) * 7;
      const ly = handY + Math.cos(swing) * 7;
      const along = t * 22;
      // the glass wall: his light runs along it, its bars and the leaves
      // behind it go by
      d.rect(0, 0, 74, 31, 1);
      d.glow(lx + 7 + 10 * Math.sin(swing), ly - 4, 44, 11);
      for (let i = 0; i < 2; i++) frond(d, ((((i * 57 + 40 - along) % 114) + 114) % 114) - 22, 33, -1.9 + i * 0.5, 34, 5, SUB);
      for (let i = 0; i < 6; i++) d.rect(((((i * 18 - along) % 108) + 108) % 108) - 10, 0, 1, 31, 0);
      d.rect(0, 6, 76, 1, 0);
      shade(d, 94, 62, 13);
      d.rect(0, 30, 60, 1, 5);
      d.carve(art("watchman"), x, y, step);
      d.sprite(art("watchman"), x, y, step);
      // his arm, and what hangs from it
      d.limb(x + 11, y + 14, 2.4, handX - 1, handY + 0.5, 2, 0);
      d.limb(x + 11, y + 14, 1.3, handX - 2, handY + 0.5, 0.9, 10);
      d.disc(handX - 0.5, handY, 1.2, 15);
      d.glow(lx, ly, 15, 5 + Math.sin(t * 31));
      d.stamp(art("lantern"), lx, ly, 1.15, -swing);
      if (s.sub) {
        // it comes to the light, and stays by it
        const k = ease.out(ramp(t, 0.55, 1.1));
        const a = t * 5;
        flyer(d, art, lerp(74, handX + 12, k) + Math.cos(a) * 4, lerp(-8, ly - 4, k) + Math.sin(a * 1.3) * 4, 9, t * 22, -0.5 + Math.cos(a) * 0.3);
      }
      prizeThen(d, s, t - 0.3, 1.05, 92, 70);
    },
  },

  /** A hit at the lit lamp: a moth spirals in, and the lamp flares. `marks`
   * says how many are gathered now, `sub` says it in words. */
  phototaxis: {
    durS: 2,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const cx = 14;
      const cy = 18;
      const hit = 0.42;
      const u = t - hit;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n++;
      if (!s.marks.length) n = 1;
      const flare = u < 0 ? 0 : Math.exp(-u * 5);
      d.glow(cx, cy, 44 + 100 * flare, 6 + 9 * flare);
      if (u > 0) d.rays(cx, cy, 12, t * 1.2, 5 + 8 * flare, 12);
      for (let pass = 0; pass < 2; pass++) {
        if (pass) {
          d.carve(art("lamp"), cx - 13, 0, 1);
          d.sprite(art("lamp"), cx - 13, 0, u < 0 && Math.floor(t * 24) % 4 === 0 ? 0 : 1);
          d.glow(cx, cy, 40, 15 * flare);
        }
        // those already here circle, behind the lamp and before it
        for (let i = 0; i < n - 1; i++) {
          const a = t * 5.2 + i * 2.6;
          const front = Math.sin(a) > 0;
          if (front !== (pass === 1)) continue;
          flyer(d, art, cx + 3 + Math.cos(a) * 20, 16 + Math.sin(a) * 11, front ? 9 : 6.5, t * 22 + i, Math.cos(a) * 0.5, front ? 0 : -3);
        }
      }
      // the newest spirals in from behind us and settles on the cage
      const k = ease.out(ramp(t, 0, hit));
      if (k > 0.97) resting(d, art, cx + 15, cy - 1, u, false, 2);
      else {
        const a = 0.1 + (1 - k) * 5;
        const r = 15 + 80 * (1 - k);
        flyer(d, art, cx + Math.cos(a) * r, cy - 1 + Math.sin(a) * r * 0.4, lerp(30, 12, k), t * 24, (1 - k) * 1.4 - 0.5);
      }
      d.sparks(cx, cy, u, 33, 22, 100, 40, 0.7);
      shade(d, 90, 72, 6 * ramp(u, 0, 0.12));
      prizeThen(d, s, u, 0.9, 84, 86);
    },
  },

  /** One more moth in the house: three perches, and who is on them. */
  "moth-count": {
    durS: 1.25,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      let last = -1;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) last = i;
      d.glow(21 + Math.max(0, last) * 43, 12, 44, 6);
      d.sprite(art("bed"), 0, 20);
      for (let i = 0; i < s.marks.length; i++) {
        const x = 21 + i * 43;
        const bob = Math.sin(t * 3 + i * 2);
        if (i < last) moth(d, art("moth"), x, 11 + bob, 1.45, t * 7 + i * 2, 0, -2);
        else if (i === last) {
          const k = ease.out(ramp(t, 0, 0.3));
          moth(d, art("moth"), lerp(64, x, k), lerp(30, 11, k) + bob, lerp(7, 1.75, k), t * 20, 0);
          d.sparks(x, 11, t - 0.26, 50 + i, 20, 70, 40, 0.8);
        } else moth(d, art("moth"), x, 11, 1.4, 0.5, 0, -11); // still to come
      }
      d.shake(t - 0.28, 2);
      const style = lineFor(s.caption);
      d.rect(0, 21, 128, 11, 4, SUB);
      d.slam(s.caption, 64, 22, style, t - 0.3);
      d.shine(s.caption, 64, 22, style, ramp(t, 0.65, 1.05));
    },
  },

  /** Three moths: they go down into the orchid, and wait there. It stands
   * open beside the words, because it is what to shoot. */
  "swarm-lit": {
    durS: 2.1,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const aside = ease.inOut(ramp(t, 0.46, 0.68));
      const breath = 0.5 + 0.5 * Math.sin(t * 7);
      const cx = lerp(64, 13, aside);
      const cy = 14;
      d.glow(cx, 16, 76, 7 + 3 * breath);
      d.rays(cx, cy, 11, t * 0.8, 4 + 3 * breath, 20);
      orchid(d, art, cx, cy, 1.12 + 0.07 * breath, 1, breath * 2 - 1);
      // one behind another, round and down into the throat
      for (let i = 0; i < 9; i++) {
        const turn = t * 0.85 + i / 9;
        const q = turn - Math.floor(turn);
        const a = i * 2.4 + q * 4;
        const r = lerp(78, 46, aside) * (1 - q) ** 1.3;
        const x = cx + Math.cos(a) * r;
        flyer(d, art, x, 17 + Math.sin(a) * r * 0.4, 3 + lerp(17, 7, aside) * (1 - q), t * 22 + i, Math.cos(a) * 0.5, x > 34 ? -8 * aside : 0);
      }
      const u = t - 0.62;
      shade(d, 84, 78, 8 * ramp(u, -0.1, 0.05));
      shoot(d, s, t, u);
    },
  },

  /** SWARM: every moth in the garden crowds round the lamp, then breaks. */
  swarm: {
    durS: 2.3,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const burst = 0.9;
      const u = t - burst;
      if (u < 0) {
        const k = t / burst;
        const on = ramp(t, 0, 0.14);
        d.rect(0, 0, 128, 32, 2 * on);
        d.glow(64, 16, 90, (5 + 6 * k) * on);
        d.sprite(art("lamp"), 51, 0, 1);
        d.glow(63.5, 18, 20 + 14 * k, 3 + 5 * k + 2 * Math.sin(t * 40));
        // in from every side and round the lamp, more and more of them
        for (let i = 0; i < 15; i++) {
          const q = clamp01((k - (i / 15) * 0.6) / 0.34);
          if (q <= 0) continue;
          const a = i * 2.4 + t * (3.2 + rnd(i + 5));
          const r = lerp(100, 27 + 27 * rnd(i + 340), ease.out(q));
          const x = 64 + Math.cos(a) * r;
          const before = Math.abs(x - 64) < 17 ? AGAINST_LIGHT : 1;
          flyer(d, art, x, 16 + Math.sin(a) * 12, lerp(18, 8 + 4 * rnd(i), ease.out(q)), t * 24 + i, Math.cos(a) * 0.6, 0, before);
        }
        d.shake(t - 0.4, 2 * k, 0.5);
        return;
      }
      d.rays(64, 16, 16, u * 0.9, 9 * (1 - ramp(u, 0.3, 1.3)) + 3, 5);
      for (let i = 0; i < 13; i++) {
        // out of the light and over our heads, round and round
        const turn = u * 0.9 + i / 13;
        const q = turn - Math.floor(turn);
        const a = i * 2.4 + Math.floor(turn) * 1.3 + u * 0.6;
        const r = 10 + 84 * q * q;
        const x = 64 + Math.cos(a) * r;
        flyer(d, art, x, 16 + Math.sin(a) * r * 0.36, 3 + 21 * q * q, t * 22 + i, Math.cos(a) * 0.5, -7 * ramp(u, 0.1, 0.25) * clamp01((58 - Math.abs(x - 64)) / 10));
      }
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      shade(d, 64, 80, 4 * ramp(u, 0.05, 0.2));
      const title = titleFor(s.caption);
      d.slam(s.caption, 64, 3, title, u - 0.08);
      d.shine(s.caption, 64, 3, title, ramp(u, 0.6, 1.05));
      d.slam(s.sub, 64, 20, lineFor(s.sub), u - 0.32);
      d.shake(u - 0.21, 4, 0.3);
    },
  },

  /** The lit lamp in a swarm: the glass cannot hold it. */
  "swarm-jackpot": {
    durS: 1.6,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const bang = 0.17;
      const u = t - bang;
      if (u < 0) {
        d.glow(64, 17, 80, 8);
        d.sprite(art("lamp"), 51, 0, 1);
        d.glow(63.5, 18, 20 + 60 * t, 7);
        for (let i = 0; i < 4; i++) flyer(d, art, 64 + (i < 2 ? -1 : 1) * (i % 3 ? 27 : 50), 16 + (i & 1 ? -4 : 5), 12, t * 30 + i, (i - 1.5) * 0.3);
        d.shake(t, 3);
        return;
      }
      d.rays(64, 16, 14, 0.3 - u * 0.8, 13 * (1 - ramp(u, 0, 0.8)) + 4, 6);
      d.glow(64, 16, 110, 13 * (1 - ramp(u, 0, 0.4)));
      d.ring(64, 17, u * 190, 9, 15 * (1 - ramp(u, 0, 0.4)), MAX);
      // the globe in pieces
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        const r = 10 + (1 - Math.exp(-3 * u)) * (40 + 46 * rnd(i + 70));
        const x = 64 + Math.cos(a) * r;
        const y = 17 + Math.sin(a) * r * 0.55 + 26 * u * u;
        d.line(x, y, x + Math.cos(a + u * 14) * 4, y + Math.sin(a + u * 14) * 4, 15 * (1 - u / 1.6), 9 * (1 - u / 1.6));
      }
      // and the moths thrown clear, to beat at either end of the panel
      for (let side = -1; side <= 1; side += 2) {
        const q = 1 - Math.exp(-4.5 * u);
        flyer(d, art, 64 + side * lerp(10, 48, q), 20 + Math.sin(t * 6 + side), lerp(40, 15, q), t * 19 + side, side * lerp(0.9, 0.25, q));
      }
      d.sparks(64, 17, u, 620, 40, 160, 40, 1);
      shade(d, 64, 84, 7 * ramp(u, 0.05, 0.2));
      award(d, s, u);
    },
  },

  /** The swarm settles along the beds; then what it was worth. */
  "swarm-over": {
    durS: 2.6,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const late = t - 1.15;
      const night = ramp(late, 0, 0.3);
      d.glow(64, -4, 70, 8 * (1 - ramp(t, 0, 1.6)) + 2);
      d.sprite(art("bed"), 0, 20, 0, 0, 1);
      for (let i = 0; i < 7; i++) {
        const lag = rnd(i + 30) * 0.45;
        const down = ramp(t, lag, lag + 0.65);
        const x = 10 + i * 18 + Math.sin(t * 5 + i) * 9 * (1 - down);
        const y = lerp(-10, 24 - 2 * (i & 1), ease.out(down));
        // once it is down its wings lie open, and only breathe
        const beat = down < 1 ? t * 22 + i : 0.25 + 0.3 * Math.sin(t * 4 + i * 1.7);
        flyer(d, art, x, y, 15 - 5 * down, beat, Math.sin(t * 3 + i) * 0.5 * (1 - down), lerp(0, x > 24 && x < 104 ? -8 : -1, night));
      }
      if (late < 0) {
        const style = titleFor(s.caption);
        d.enter(s.caption, 64, 2, style, t - 0.1, "drop", 0.02);
        d.shine(s.caption, 64, 2, style, ramp(t, 0.6, 1.05));
        return;
      }
      d.sparks(64, 16, late - 0.47, 91, 26, 100, 50, 0.8);
      prize(d, s.sub, s.points, late);
    },
  },

  /** A ride on the vine: the ball runs over the palms from west to east. */
  canopy: {
    durS: 1.45,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const along = t * 95;
      // palms black against the moonlit mist, slow, and never across the moon
      // itself; the glass road; leaves before it, fast
      const words = ramp(t, 0.24, 0.36);
      d.gradient(0, 0, 128, 32, 2, 8);
      d.glow(13, 9, 60, 8);
      d.disc(13, 9, 8.5, 15);
      d.disc(16, 12, 2, 12);
      d.disc(10, 6, 1.4, 12);
      for (let i = 0; i < 2; i++) {
        const x = 78 + i * 46 - along * 0.28;
        d.limb(x, 33, 1.6, x + 2, 12, 0.9, 0);
        for (let j = -2; j <= 2; j++) petal(d, x + 2, 12, x + 2 + j * 8, 3 + j * j * 3.2 + Math.sin(t * 4 + i + j), 2.6, 1);
      }
      d.gradient(0, 24, 128, 8, 4, 1);
      shade(d, 90, 70, 15 * words);
      const ride = ramp(t, 0, 1.3);
      const wave = 2 * Math.sin(t * 5);
      for (let x = 0; x < 128; x++) {
        const y = road(x) + wave;
        d.plot(x, y, 15);
        d.rect(x, y + 1, 1, 4, 5);
        d.plot(x, y + 5, 10);
        // ties under the rails, and a vine wound about them
        const k = (((x + along) % 17) + 17) % 17;
        if (k < 2) d.rect(x, y + 1, 1, 32, 8);
        const v = Math.sin((x + along) * 0.24);
        d.plot(x, y + 2 + v * 3, 12);
        if (k > 7 && k < 11) d.disc(x, y + 2 + v * 4, 1.2, 9);
      }
      const bx = lerp(-16, 33, ease.out(ride));
      const by = road(bx) + wave - 7;
      d.streaks(t, 9, 7, Math.PI, 190, 22, 7);
      for (let i = 1; i < 5; i++) d.disc(bx - i * 5, by + 1, 5 - i, 7 - i, MAX);
      d.disc(bx, by, 8, 0);
      steelBall(d, bx, by, 7);
      for (let i = 0; i < 2; i++) {
        const x = ((((i * 110 - along * 2.1) % 220) + 220) % 220) - 40;
        d.sprite(art("split-leaf"), x, 19, 0, 0, -8, i > 0);
      }
      shade(d, 90, 70, 7 * words);
      award(d, s, t - 0.28, 88, 78);
    },
  },

  /** The marquee shot: pollen carried from the west bed to the east. */
  "cross-pollination": {
    durS: 2.15,
    enter: "push-left",
    exit: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const land = 0.68;
      const u = t - land;
      const k = ramp(t, 0.08, land);
      const sunk = ramp(u, 0.05, 0.3);
      const level = lerp(15, 12, sunk);
      const tall = lerp(18, 11, sunk);
      const jolt = u > 0 ? Math.exp(-u * 6) * Math.cos(u * 26) * 4 : 0;
      d.glow(112, 14, 60 * ramp(u, -0.1, 0.1) + 24, u < 0 ? 4 : 9 * (1 - ramp(u, 0, 0.9)));
      if (u > 0) d.rays(114, 13, 14, u * 0.8, 9 * (1 - ramp(u, 0, 1.1)) + 2, 14);
      stem(d, 12, tall, Math.sin(t * 2) + 4 * Math.exp(-t * 5) * Math.cos(t * 20), 1, 20, level, t);
      stem(d, 115, tall, jolt, u < 0 ? 0.1 : 0.1 + 0.9 * ease.out(ramp(u, 0, 0.4)), 20, level, t);
      if (k > 0 && u < 0.5) {
        for (let i = 1; i < 30; i++) {
          // the grains it sheds on the way, sinking
          const q = k - i * 0.027;
          const sink = (i * 0.027 + Math.max(0, u)) * 14;
          if (q > 0) d.rect(lerp(15, 112, q) + rnd(i) * 5, flight(q) + rnd(i + 40) * 9 + sink, 1 + (i & 1), 1, 15 - i * 0.35, MAX);
        }
        if (u < 0) flyer(d, art, lerp(15, 110, k), flight(k), 12 + 12 * Math.sin(k * Math.PI), t * 21, lerp(0.35, 0.9, k));
      }
      if (u < 0) return;
      d.flash(14 * (1 - ramp(u, 0, 0.13)));
      d.sparks(114, 12, u, 140, 40, 130, 46, 1);
      d.sparks(13, 12, u - 0.3, 190, 26, 90, 40, 1);
      pollen(d, t, 44, 40, 11, 16);
      d.rect(0, 0, 128, 12, 6 * sunk, SUB);
      shade(d, 64, 52, 8 * sunk);
      award(d, s, u - 0.06);
    },
  },

  /** All four return lanes: four blooms puff, one after another, and the bonus
   * goes up. `sub` is the new multiplier. */
  pollen: {
    durS: 1.75,
    enter: "push-up",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.66;
      const dim = ramp(u, 0, 0.12);
      for (let i = 0; i < 4; i++) {
        const x = 16 + i * 32;
        const k = t - 0.12 - i * 0.12;
        const kick = k > 0 ? Math.exp(-k * 8) * Math.cos(k * 30) : 0;
        const size = (k > 0 ? 14 : 12) * (1 + 0.45 * kick);
        flower(d, x, 21, size, 0.85, 0.45 + 0.55 * ramp(k, -0.05, 0.1), t * 0.5 + i, lerp(k > 0 ? 14 : 7, 4, dim));
        if (k <= 0) continue;
        // the cloud hangs, spreads and thins
        d.glow(x, 19 - 22 * k, 13 + 26 * ramp(k, 0, 0.5), 13 * (1 - ramp(k, 0, 0.7)));
        for (let g = 0; g < 24; g++) {
          const a = -Math.PI / 2 + (rnd(i * 40 + g) - 0.5) * 2.4;
          const r = (1 - Math.exp(-5 * k)) * (8 + 22 * rnd(i * 40 + g + 20));
          const big = g % 3 === 0 ? 2 : 1;
          d.rect(x + Math.cos(a) * r, 19 + Math.sin(a) * r + 12 * k * k, big, big, 15 * (1 - ramp(k, 0.4, 1.2)), MAX);
        }
      }
      if (u < 0) return;
      // it goes on coming down behind the words, the near grains out of focus
      for (let i = 0; i < 26; i++) {
        const near = i % 4 === 0;
        const y = rnd(i + 800) * 44 + t * (near ? 34 : 17);
        d.disc(rnd(i + 840) * 128 + 3 * Math.sin(t * 2 + i), y - Math.floor(y / 44) * 44 - 6, near ? 2.6 : 0.8, near ? 4 : 8, MAX);
      }
      d.slam("POLLEN", 40, 2, STYLE.title, u);
      d.slam("COUNT", 40, 17, STYLE.title, u - 0.1);
      d.shine("POLLEN", 40, 2, STYLE.title, ramp(u, 0.45, 0.8));
      d.shine("COUNT", 40, 17, STYLE.title, ramp(u, 0.5, 0.85));
      d.glow(102, 16, 40, 10 * (1 - ramp(u, 0.3, 0.7)) * (u > 0.3 ? 1 : 0));
      d.punch(s.sub, 101, 16, STYLE.title, 1.9, u - 0.2);
      d.shake(u - 0.33, 4);
    },
  },

  /** A bank down: a stem snaps upright and its bloom opens. `marks` is the
   * bed so far, the last true one being new. */
  bloom: {
    durS: 1.85,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      let last = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) last = i;
      const snap = 0.12;
      const u = t - snap;
      const dim = ramp(t, 0.72, 0.84);
      const level = lerp(15, 6, dim);
      const x = 14 + last * 25;
      d.glow(x, 10, 46, u > 0 ? 11 * (1 - ramp(u, 0.1, 0.8)) : 2);
      for (let i = 0; i < s.marks.length; i++) {
        if (i === last) continue;
        const sway = Math.sin(t * 2.4 + i) * 1.2 + (u > 0 ? Math.exp(-u * 5) * Math.cos(u * 24 + i) * 3 : 0);
        stem(d, 14 + i * 25, s.marks[i] ? 21 : 13, sway, s.marks[i] ? 1 : 0.04, s.marks[i] ? 11 : 9, (i === 0 || i === 4 ? 15 : level) * (s.marks[i] ? 0.75 : 0.45), t);
      }
      // bent double, then up like a spring
      const up = u < 0 ? 0 : 1 - Math.exp(-u * 10) * Math.cos(u * 24);
      stem(d, x, lerp(7, 21, up), lerp(11, 0, up) + Math.sin(t * 3), ramp(u, 0.1, 0.55), lerp(8, 17, ease.out(ramp(u, 0.05, 0.5))), level, t);
      d.sparks(x, 11, u - 0.3, 210 + last, 26, 90, 50, 0.8);
      d.shake(u, 3, 0.2);
      if (dim > 0) {
        pollen(d, t, 80, 24, 9, 12);
        award(d, s, t - 0.74, 64, 84);
      }
    },
  },

  /** All five: the whole bed in flower at once. */
  "full-bed": {
    durS: 2,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const dim = ramp(t, 0.62, 0.76);
      d.glow(64, 16, 90, 7 * ramp(t, 0, 0.5) * (1 - 0.5 * dim));
      for (let j = 0; j < 5; j++) {
        // each over its neighbour, the one in the middle last
        const i = BED_ORDER[j];
        const k = ramp(t, j * 0.08, j * 0.08 + 0.36);
        const edge = i === 0 || i === 4;
        flower(
          d, 64 + (i - 2) * 27, 16 + (i & 1 ? 5 : -2), ease.back(k) * (i === 2 ? 25 : 20), 0.95, k,
          (i & 1 ? 1 : -1) * t * 0.5 + i, lerp(15, edge ? 11 : 5.5, dim),
        );
        d.sparks(64 + (i - 2) * 27, 14, t - j * 0.08 - 0.2, 260 + i * 40, 14, 90, 40, 0.7);
      }
      d.shake(t - 0.5, 3);
      if (!dim) return;
      pollen(d, t, 90, 34, 12, -12);
      award(d, s, t - 0.64, 64, 90);
    },
  },

  /** First rung: a seed splits, and the shoot breaks the soil. */
  seedling: {
    durS: 1.6,
    enter: "push-up",
    draw(d, s) {
      const { t } = s;
      const x = 21;
      const soil = 21;
      const up = ease.out(ramp(t, 0.16, 0.6));
      const free = ramp(t, 0.34, 0.46);
      d.glow(x, 2, 34, 4 + 6 * free);
      d.beam(x + 46, -26, 2.2, 0.16, 74, 1, 7, MAX);
      d.gradient(0, soil, 128, 11, 7, 2);
      for (let i = 0; i < 40; i++) d.disc(rnd(i + 500) * 128, soil + 1.5 + rnd(i + 540) * 9, 0.6 + rnd(i) * 0.9, i % 3 ? 1 : 9);
      d.rect(0, soil, 128, 1, 11);
      // the seed, and its halves falling open
      const split = ease.out(ramp(t, 0.05, 0.25));
      d.disc(x, 27, 6, 0);
      petal(d, x - 1 - split * 2, 30, x - 2 - split * 5, 22 + split * 3, 3.4, 14);
      petal(d, x + 1 + split * 2, 30, x + 2 + split * 5, 22 + split * 3, 3.4, 10);
      for (let i = -1; i <= 1; i++) d.line(x, 28, x + i * 6 * up, 31, 12, 5);
      // the shoot: crooked under the soil, straight once it is through
      const top = lerp(27, 7, up);
      const hook = lerp(6, 0, free) + Math.sin(t * 4) * 0.7;
      d.limb(x, 27, 1.5, x - hook * 0.3, lerp(27, top, 0.6), 1.5, 11);
      d.limb(x - hook * 0.3, lerp(27, top, 0.6), 1.5, x + hook, top, 1.3, 14);
      const leaf = ease.back(ramp(t, 0.42, 0.72));
      petal(d, x + hook, top + 1, x + hook - 3 - 11 * leaf, top - 5 + leaf * 2 + Math.sin(t * 5), 1.5 + 2.8 * leaf, 15);
      petal(d, x + hook, top + 1, x + hook + 3 + 11 * leaf, top - 5 + leaf * 3 - Math.sin(t * 5), 1.5 + 2.8 * leaf, 11);
      for (let i = 0; i < 12; i++) {
        // crumbs thrown up where it broke through
        const k = t - 0.34;
        if (k > 0) d.disc(x + (rnd(i + 80) - 0.5) * 70 * k, soil - 46 * k * (0.4 + rnd(i + 90)) + 120 * k * k, 0.9, k < 0.7 ? 10 : 0, MAX);
      }
      d.shake(t - 0.34, 2);
      shade(d, 86, 78, 5 * ramp(t, 0.36, 0.5));
      award(d, s, t - 0.42, 84, 84);
    },
  },

  /** Second rung: a fat bud, a drop of dew, and light in the seams. */
  bud: {
    durS: 1.6,
    enter: "blinds",
    draw(d, s) {
      const { t } = s;
      const hit = 0.34;
      const u = t - hit;
      const swell = 1 + 0.06 * Math.sin(t * 7) + (u > 0 ? 0.2 * Math.exp(-u * 7) * Math.cos(u * 26) + 0.08 : 0);
      const cx = 23;
      d.glow(cx, 14, 40, 4 + (u > 0 ? 7 * Math.exp(-u * 2) + 2 : 0));
      if (u > 0) d.rays(cx, 12, 9, t, 6 * Math.exp(-u) + 2, 10);
      d.limb(cx - 5, 36, 2.2, cx, 24, 2, 7);
      petal(d, cx - 3, 31, cx - 20, 23 + Math.sin(t * 2), 4, 7);
      petal(d, cx - 1, 30, cx + 17, 24 - Math.sin(t * 2), 4, 5);
      // folded petals, back then front, and the green cup that holds them
      petal(d, cx - 1, 25, cx - 5 * swell, 2, 6 * swell, 9);
      petal(d, cx + 1, 25, cx + 6 * swell, 3, 6 * swell, 8);
      petal(d, cx, 26, cx + Math.sin(t * 3) * 0.6, 0, 6.5 * swell, 15);
      petal(d, cx - 2, 27, cx - 9 * swell, 12, 3.4, 10);
      petal(d, cx + 2, 27, cx + 9 * swell, 13, 3.4, 6);
      petal(d, cx, 28, cx, 15, 3.6, 9);
      if (u > 0) {
        // light through the seams
        d.line(cx - 4, 5, cx - 3, 18, 15, 6);
        d.line(cx + 5, 6, cx + 3, 18, 15, 6);
      }
      // the drop that woke it
      if (u < 0) {
        const y = lerp(-14, 1, (t / hit) ** 2);
        d.disc(cx, y, 2.4, 15);
        d.line(cx, y - 8, cx, y, 0, 13);
      } else {
        for (let i = -1; i <= 1; i += 2) d.sparks(cx, 2, u, 310 + i, 14, 80, 130, 0.6);
        d.ring(cx, 2, u * 50, 1.5, 13 * (1 - ramp(u, 0, 0.35)), MAX);
      }
      shade(d, 88, 72, 4 * ramp(u, 0, 0.12));
      award(d, s, u - 0.02, 86, 80);
    },
  },

  /** Third rung: three blooms whirl in and the ribbon pulls them tight. */
  corsage: {
    durS: 1.65,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const tie = 0.4;
      const u = t - tie;
      const k = ease.out(ramp(t, 0, tie));
      const knot = u > 0 ? 1 + 0.25 * Math.exp(-u * 9) * Math.cos(u * 30) : 1;
      const cx = 24;
      d.glow(cx, 13, 44, 5 + (u > 0 ? 8 * Math.exp(-u * 4) : 0));
      petal(d, cx, 20, cx - 23 * k, 8 + Math.sin(t * 3), 4, 6);
      petal(d, cx, 20, cx + 23 * k, 9 - Math.sin(t * 3), 4, 5);
      petal(d, cx, 20, cx - 19 * k, 25, 3.6, 6);
      petal(d, cx, 20, cx + 19 * k, 25, 3.6, 4);
      for (let i = 0; i < 3; i++) {
        // each from a far corner, spinning
        const a = -2.5 + i * 0.95 + (1 - k) * 5;
        const r = lerp(90, i === 1 ? 7 : 12, k);
        flower(d, cx + Math.cos(a) * r, 13 + Math.sin(a) * r * 0.55, (i === 1 ? 13 : 12) * knot, 0.95, 1, (1 - k) * 7 + i + Math.sin(t * 2) * 0.1, i === 1 ? 15 : 11);
      }
      if (u > -0.06) {
        const pull = ease.back(ramp(u, -0.06, 0.12));
        d.stamp(art("bow"), cx, 23, 1.05 * pull * knot, Math.sin(t * 5) * 0.05);
      }
      d.sparks(cx, 16, u, 340, 26, 110, 50, 0.7);
      for (let i = 0; i < 7; i++) {
        // petals shaken loose
        const y = 6 + u * (16 + 14 * rnd(i + 20)) + i * 2;
        const x = cx + 14 + rnd(i) * 70 + Math.sin(t * 4 + i) * 4;
        if (u > 0 && y < 34) petal(d, x, y, x + 5 * Math.cos(t * 5 + i), y + 4 * Math.sin(t * 5 + i), 1.8, 9);
      }
      d.shake(u, 3);
      shade(d, 88, 72, 5 * ramp(u, 0.02, 0.14));
      award(d, s, u - 0.05, 87, 80);
    },
  },

  /** The top rung, for the attract show: in play it opens LIGHTS OUT. */
  orchid: {
    durS: 2.2,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const open = ramp(t, 0.05, 0.75);
      const aside = ease.inOut(ramp(t, 0.62, 0.86));
      d.glow(lerp(64, 27, aside), 15, 56, 7 * open);
      d.rays(lerp(64, 27, aside), 15, 11, t * 0.7, 6 * open, 18);
      orchid(d, art, lerp(64, 27, aside), 14 + Math.sin(t * 2.4), lerp(0.8, 1.06, open) + 0.25 * Math.sin(open * Math.PI), open);
      pollen(d, t, 30, 22, 9, 8);
      shade(d, 92, 70, 5 * aside);
      award(d, s, t - 0.82, 92, 70);
    },
  },

  /** The video mode itself. */
  "lights-out-game": lightsOut,

  /** What was called: three windows, `marks` says which had a moth in them. */
  panes: {
    durS: 1.9,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const words = ramp(t, 0.62, 0.76);
      let won = false;
      for (let i = 0; i < s.marks.length; i++) {
        const k = t - 0.08 - i * 0.16;
        const hit = s.marks[i] === true;
        won ||= hit;
        const x = 1 + i * 42;
        pane(d, art, x, 3, hit && k > 0, t, hit && k > 0 ? 2 : -2, i === 1);
        if (!hit || k <= 0) continue;
        d.glow(x + 21, 17, 30, 12 * (1 - ramp(k, 0, 0.3)));
        const mx = settleX(x, i === 1);
        if (k > 0.14) resting(d, art, mx, 16, t + i, i === 1);
        else moth(d, art("moth"), mx, 16, lerp(4, 1.4, k / 0.14), t * 20, i === 1 ? 0.5 : -0.5);
      }
      // called: the lamps come back on over them
      if (won) for (let i = 0; i < 16; i++) d.plot(4 + i * 8, 0, Math.floor(t * 10 + i) % 2 ? 14 : 7);
      if (words > 0) {
        d.fade(lerp(1, 0.34, words));
        award(d, s, t - 0.62);
      }
    },
  },

  /** THE MISTER: a hiss, a bank of fog, and the ball thrown back out of it. */
  mister: {
    durS: 1.4,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const on = ramp(t, 0.02, 0.16);
      const u = t - 0.3;
      frond(d, 122, 34, -2, 34, 4);
      frond(d, 104, 35, -1.3, 30, 4);
      // the spray: a cone of fine drops, tearing along
      d.beam(20, 11, 0.16, 0.34, 130 * on, 10, 1, MAX);
      for (let i = 0; i < 54; i++) {
        const q = (t * (1.4 + rnd(i)) + rnd(i + 90)) % 1;
        const a = 0.16 + (rnd(i + 180) - 0.5) * 0.66;
        const r = q * 118 * on;
        d.plot(20 + Math.cos(a) * r, 11 + Math.sin(a) * r, 15 - 9 * q, MAX);
      }
      fog(d, 20, 128, 27, 4, 20, t * 2, 7 * on);
      fog(d, 60, 130, 15, 2, 22, t * 2.4 + 5, 4 * ramp(t, 0.1, 0.5));
      // in it falls; back up it goes
      const y = u < 0 ? lerp(-9, 24, ramp(t, 0.06, 0.3) ** 2) : lerp(24, -30, ramp(u, 0, 0.34));
      if (u > 0) for (let i = 1; i < 6; i++) d.disc(44, y + i * 6, 5 - i * 0.6, 12 - i * 2, MAX);
      if (y > -9) {
        d.disc(44, y, 8, 1);
        steelBall(d, 44, y, 7);
      }
      d.glow(44, 24, 50, 13 * (1 - ramp(u, 0, 0.25)) * (u > 0 ? 1 : 0));
      d.sparks(44, 22, u, 410, 24, 110, 70, 0.7);
      d.carve(art("nozzle"), 0, 3);
      d.sprite(art("nozzle"), Math.floor(t * 30) % 2, 3);
      d.shake(u, 3);
      shade(d, 78, 88, 6 * ramp(u, 0.06, 0.2));
      award(d, s, u - 0.08, 78, 92);
    },
  },

  /** The cold frame: in under the lid, which claps shut, along inside among the
   * seedlings, out of the far end, and off through the dark garden with us
   * beside it. */
  coldframe: {
    durS: 1.6,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const clap = 0.24;
      const out = 0.56;
      const u = t - clap;
      const v = t - out;
      const bx = u < 0 ? lerp(134, 88, ramp(t, 0.02, clap)) : lerp(88, 15, ramp(t, clap, out));
      const by = u < 0 ? lerp(-6, 19, ramp(t, 0.02, clap) ** 2) : 20 - 3 * Math.abs(Math.sin(u * 14));
      const inside = u > 0 && v < 0;
      // once it is out it is the garden that moves, to the right
      const ox = v > 0 ? v * 190 : 0;
      d.stars(t, 3, 18, v > 0 ? 24 : 0, 0, 7);
      if (ox < 112) {
        // the frame: a low box, higher at the back, and what grows in it
        const warm = inside ? 9 : 4;
        for (let x = 18; x < 112 - ox; x++) {
          const roof = Math.floor(9 + (x - 18) * 0.11);
          d.gradient(x + ox, roof, 1, 28 - roof, warm * 0.35, warm);
        }
        if (inside) d.glow(bx, 18, 46, 11);
        for (let i = 0; i < 8; i++) {
          const x = 24 + i * 11.5;
          const push = u > 0 ? 8 * Math.exp(-(((x - bx) / 12) ** 2)) * (x < bx ? -1 : 1) : 0;
          const sway = Math.sin(t * 5 + i) * 0.8 + push;
          d.line(x + ox, 27, x + ox + sway * 0.6, 20, 2, 2);
          petal(d, x + ox + sway * 0.5, 22, x + ox - 5 + sway, 15, 2.6, inside ? 15 : 9);
          petal(d, x + ox + sway * 0.5, 22, x + ox + 5 + sway, 14, 2.6, inside ? 11 : 6);
        }
      }
      if (v > 0) {
        d.glow(15, 20, 30, 6 * ramp(v, 0, 0.2));
        d.streaks(t, 9, 8, 0, 210, 20, 6);
        for (let i = 0; i < 2; i++) d.sprite(art("bed"), ((t * 190) % 128) - i * 128, 20, 0, 0, 1);
      }
      if (bx < 135) {
        d.disc(bx, by, 7, 0);
        steelBall(d, bx, by, 6);
      }
      if (ox < 112) {
        // the lid, hinged at the back: open, then down with a bang
        const jump = u > 0 ? Math.exp(-u * 8) * Math.abs(Math.sin(u * 22)) * 0.16 : 0;
        const tilt = 0.11 - (u < 0 ? 0.62 * (1 - ramp(t, clap - 0.07, clap) ** 2) : jump);
        const lx = Math.cos(tilt);
        const ly = Math.sin(tilt);
        for (let i = 0; i <= 5; i++) {
          // light running down the bars as it moves
          const at = i * 19;
          d.line(17 + ox + lx * at, 8 + ly * at, 15 + ox + lx * at, 12 + ly * at, 13, 6);
        }
        d.limb(16 + ox, 8, 1.1, 16 + ox + lx * 98, 8 + ly * 98, 1.1, 14);
        d.line(16 + ox, 11, 16 + ox + lx * 98, 11 + ly * 98, 7, 7);
        d.rect(14 + ox, 27, 102, 5, 8);
        d.rect(14 + ox, 27, 102, 1, 14);
        for (let i = 0; i < 6; i++) d.rect(22 + ox + i * 17, 28, 1, 4, 3);
      }
      d.glow(104, 17, 40, 12 * (u > 0 ? Math.exp(-u * 11) : 0));
      d.shake(u, 4, 0.2);
      if (v < 0) return;
      // over the words' share of the grass and no more
      shade(d, 82, 84, 11 * ramp(v, 0, 0.12));
      award(d, s, v, 78, 96);
    },
  },

  /** Everything is ready: the century plant is straining at the roof. The
   * house slides over to make room for the words, still at it. */
  "century-lit": {
    durS: 2.2,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const aside = ease.inOut(ramp(t, 0.5, 0.74));
      const beat = Math.max(0, Math.sin(t * 9));
      const ox = Math.round(-50 * aside);
      const cx = 64 + ox;
      d.glow(cx, 10, 80, 5 + 7 * beat);
      if (aside > 0) d.rays(cx, 12, 13, t * 0.7, (3 + 6 * beat) * aside, 24);
      glasshouse(d, art, 128, 0, 1 + 5 * beat, ox);
      // light climbs the stalk inside, pulse after pulse, and it swells
      petal(d, cx, 18, cx, 3 - 2 * beat, 5 + 2 * beat, 15);
      for (let side = -1; side <= 1; side += 2) petal(d, cx, 18, cx + side * (11 + 2 * beat), 9 - beat, 3.4, 12);
      d.shake(t % 0.7, 1.5 + beat, 0.5);
      const u = t - 0.68;
      shade(d, 88, 76, 11 * ramp(u, -0.1, 0.05));
      shoot(d, s, t, u);
    },
  },

  /** THE CENTURY BLOOM: through the dome, and over everything. */
  century: {
    durS: 2.9,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const crack = 0.62;
      const u = t - crack;
      if (u < 0) {
        const k = t / crack;
        d.stars(t, 3, 26, 0, 0, 8);
        d.glow(64, 12, 30 + 50 * k, 4 + 8 * k);
        glasshouse(d, art, 128 * ramp(t, 0, 0.3), 0, 5 * k * (0.6 + 0.4 * Math.sin(t * 46)));
        // the spike pushes at the glass from inside
        petal(d, 64, 17, 64, 17 - 20 * ease.in(k), 5, 15);
        d.shake(t, 1 + 2.5 * k, 2);
        return;
      }
      const grow = ease.out(ramp(u, 0, 0.5));
      const calm = ramp(u, 0.62, 0.8);
      d.rays(64, 16, 15, u * 0.5, 9 * (1 - calm), 6);
      d.glow(64, 16, 100, 12 * (1 - ramp(u, 0, 0.7)));
      if (u < 0.5) glasshouse(d, art, 128, ramp(u, 0, 0.5) + 0.02, 3);
      flower(d, 64, lerp(14, 18, grow), lerp(12, 74, grow) + 1.5 * Math.sin(t * 3), 0.44, 0.25 + 0.75 * ramp(u, 0, 0.55), 0.04 * Math.sin(t * 2), lerp(15, 6, calm));
      for (let i = 0; i < 26; i++) {
        // panes of the roof coming down past us
        const a = i * 2.4;
        const v = 60 + 90 * rnd(i + 600);
        const q = (1 - Math.exp(-3 * u)) / 3;
        const x = 64 + Math.cos(a) * v * q * 1.6;
        const y = 8 + Math.sin(a) * v * q + 46 * u * u;
        const spin = u * 11 + i;
        if (u < 1) d.line(x, y, x + 4 * Math.cos(spin), y + 4 * Math.sin(spin), 15, 8);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.15)));
      d.shake(u, 5, 0.45);
      if (calm > 0) pollen(d, t, 88, 40, 12, -14);
      const title = titleFor(s.caption);
      const v = u - 0.66;
      d.slam(s.caption, 64, 4, title, v);
      d.shine(s.caption, 64, 4, title, ramp(v, 0.5, 1));
      d.shake(v - SLAM_S, 4, 0.3);
      d.slam(s.sub, 64, 20, lineFor(s.sub), v - 0.3);
    },
  },

  /** The flower closes for another hundred years; then what it gave. */
  "century-over": {
    durS: 2.9,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const turn = 1.35;
      const u = t - turn;
      const shut = ease.inOut(ramp(t, 0.15, 1.5));
      d.stars(t, 3, 30, -2, 0, 9 * shut);
      d.glow(64, 24, 60, 8 * (1 - shut) + 1);
      if (u < 0) flower(d, 64, lerp(21, 29, shut), lerp(66, 30, shut), lerp(0.44, 0.6, shut), 1 - 0.9 * shut, 0, lerp(13, 9, shut));
      d.sprite(art("bed"), 0, 22, 0, 0, u < 0 ? 0 : -1);
      for (let i = 0; i < 14; i++) {
        // petals let go and rock down to the beds
        const k = t - 0.25 - i * 0.14;
        if (k < 0) continue;
        const x = 6 + rnd(i + 700) * 116 + 9 * Math.sin(k * 3.4 + i);
        const y = -4 + k * (14 + 9 * rnd(i + 720));
        const a = 0.7 * Math.sin(k * 3.4 + i + 1.5);
        const under = Math.abs(x - 64) < 46;
        if (y < 34) petal(d, x - 5 * Math.cos(a), y - 5 * Math.sin(a), x + 5 * Math.cos(a), y + 5 * Math.sin(a), 2.6, under ? 6 : 13);
      }
      if (u < 0) {
        const style = titleFor(s.caption);
        d.enter(s.caption, 64, 2, style, t - 0.1, "type", 0.03);
        d.shine(s.caption, 64, 2, style, ramp(t, 0.75, 1.2));
        return;
      }
      d.sparks(64, 18, u - 0.47, 660, 34, 130, 50, 0.9);
      prize(d, s.sub, s.points, u);
    },
  },

  /** The gates shut at dusk, with the score on them. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const clang = 0.6;
      const u = t - clang;
      const k = Math.max(0.1, ease.in(ramp(t, 0, clang)) * 0.9 + 0.1);
      const words = ramp(t, 0.78, 0.95);
      d.stars(t, 3, 30, -2, 0, 9);
      d.glow(64, 6, 50, 7 * (1 - words));
      // behind them the house puts its lamps out, window by window
      glasshouse(d, art, 128 * (1 - ramp(t, 0.1, 0.7)), 0, -2);
      d.fade(lerp(0.75, 0.25, ramp(t, 0.3, 0.8)));
      const bounce = u > 0 ? Math.exp(-u * 7) * Math.abs(Math.sin(u * 20)) * 0.06 : 0;
      for (let side = 0; side < 2; side++) gateLeaf(d, art("gate"), side === 1, k - bounce, words * 3);
      if (u > 0) {
        d.glow(64, 17, 44, 14 * (1 - ramp(u, 0, 0.25)));
        d.sparks(64, 17, u, 77, 26, 100, 80, 0.7);
      }
      d.shake(u, 4, 0.35);
      shade(d, 64, 82, 7 * words);
      // one of them slips out between the bars, and away over our heads
      if (t > 1.1) {
        const q = ramp(t, 1.1, 2.4);
        flyer(d, art, lerp(96, 119, q), 28 - 24 * q + 3 * Math.sin(t * 6), lerp(5, 13, q), t * 22, 0.5, 0);
      }
      award(d, s, t - 0.8);
    },
  },
};

/** Words against the right edge, clear of what to shoot: what is lit, and the
 * order, blinking. */
function shoot(d: Dots, s: Shot, t: number, u: number): void {
  const title = titleFor(s.caption, 96);
  const under = lineFor(s.sub, 101);
  const cx = 126 - widthOf(s.caption, title) / 2;
  d.slam(s.caption, cx, 4, title, u);
  d.shine(s.caption, cx, 4, title, ramp(u, 0.5, 0.95));
  d.shake(u - SLAM_S, 3);
  if (Math.floor(t * 6) % 3 || u < 0.6) d.enter(s.sub, 126 - widthOf(s.sub, under) / 2, 20, under, u - 0.2, "rise", 0.012);
}

/** From the ends of the bed to the middle. */
const BED_ORDER = [0, 4, 1, 3, 2];

/** One leaf of the gates swung to `shut` (0 edge on, 1 across the panel). The
 * free edge comes at us as it swings, so it stands a little taller. */
function gateLeaf(d: Dots, s: Sprite, right: boolean, shut: number, dim: number): void {
  if (!s.w) return;
  const { grid } = d;
  const src = s.frames[0];
  const wide = Math.min(128, 64 * shut);
  const tall = 0.28 * (1 - shut);
  const by = Math.round(dim) + (right ? 2 : 0);
  for (let c = 0; c < wide; c++) {
    const sc = Math.min(s.w - 1, Math.floor((c / wide) * s.w));
    const stretch = 1 + (tall * c) / wide;
    for (let y = 0; y < 32; y++) {
      const r = Math.floor((y - 16) / stretch + 16);
      const v = r >= 0 && r < s.h ? src[r * s.w + sc] : CLEAR;
      if (v !== CLEAR) grid[y * 128 + (right ? 127 - c : c)] = v > by ? v - by : 0;
    }
  }
}

/** The line of the glass road across the panel. */
const road = (x: number): number => 21 - 5 * Math.sin((x / 128) * Math.PI * 0.9 + 0.3);
/** The arc of a moth from one bed to the other. */
const flight = (u: number): number => lerp(12, 11, u) - 4 * Math.sin(u * Math.PI) + 2 * Math.sin(u * 15);

/** Ribs of the roof behind the score: fans of iron from the crown. */
function roof(d: Dots, t: number, level: number): void {
  for (let i = -4; i <= 4; i++) d.line(64 + i * 5, -2, 64 + i * 26, 34, level, level * 0.5);
  for (let i = 0; i < 3; i++) {
    const y = 4 + i * 11;
    for (let x = 0; x < 128; x++) d.plot(x, y + ((x - 64) / 64) ** 2 * (5 + i * 2), level * 0.8, MAX);
  }
  d.stars(t, 3, 16, -1, 0, 4);
}

const TOP_RUNG = rules.orchid.rungs[rules.orchid.rungs.length - 1];

const book: SceneBook = {
  scenes,
  /** The roof with the moon going over it and one moth about; in a swarm, all
   * of them round the seconds; in the century, the flower itself. */
  ambient(d, t, art, mode) {
    if (mode === "THE SWARM") {
      d.glow(114, 10, 30, 4, MAX);
      for (let i = 0; i < 12; i++) {
        const a = t * (1.1 + (i % 4) * 0.25) + i * 2.4;
        moth(d, art("mote"), 108 + Math.cos(a) * (18 + 30 * rnd(i)), 12 + Math.sin(a) * 11, 1, t * 13 + i, a, -9);
      }
      return;
    }
    if (mode) {
      flower(d, 113, 11, 30 + 2 * Math.sin(t * 1.4), 0.8, 1, t * 0.16, 4);
      pollen(d, t, 70, 16, 4, -4);
      return;
    }
    const a = t * 0.5;
    moth(d, art("moth"), 64 + 54 * Math.sin(a), 20 + 7 * Math.sin(a * 2.3), 0.9, t * 9, Math.cos(a) * 0.7, -9);
    // the moon goes over it, so that it is never a dark shape on the disc
    const x = ((t * 1.3 + 96) % 170) - 20;
    d.glow(x, 11, 30, 3);
    d.disc(x, 11, 8, 4, MAX);
    roof(d, t, 3);
  },
  attract: [
    ["orchid", { caption: "THE ORCHID", value: TOP_RUNG.points }],
    ["swarm", { caption: "THE SWARM", sub: `ALL SCORES ×${rules.swarm.scoreFactor}` }],
    ["cross-pollination", { caption: "CROSS-POLLINATION", value: rules.vine.crossPoints }],
    ["century", { caption: "CENTURY BLOOM", sub: `ALL SCORES ×${rules.century.scoreFactor}` }],
  ],
};
export default book;
