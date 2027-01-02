import { BOLD, DISPLAY, MID, SCORE, SMALL, TINY, type Font, type Glyph } from "./fonts";

/**
 * The dot grid and everything that draws on it: 128 x 32 dots, 16 levels
 * (0 dark to 15 hottest). No DOM, so `simcheck` can run every scene in Node;
 * `DotMatrix` adds the canvas.
 *
 * Scenes redraw the whole panel from a time in seconds, so nothing here keeps
 * state between frames and nothing allocates per call. Positions may be
 * fractions: they round to the nearest dot. Levels may be fractions too: soft
 * shapes dither them over a 4 x 4 pattern.
 */
export const DMD_COLS = 128;
export const DMD_ROWS = 32;

/** How a dot combines with what is already there. */
export const OVER = 0;
export const MAX = 1;
export const ADD = 2;
/** Darken: takes the level away. */
export const SUB = 3;
export type Blend = 0 | 1 | 2 | 3;

/** Marks a see-through dot in a sprite. */
export const CLEAR = 255;

/** One named picture from a table's sheet (see sheet.ts). */
export interface Sprite {
  w: number;
  h: number;
  /** Row by row, 0 to 15 or CLEAR. */
  frames: Uint8Array[];
}

export const NO_SPRITE: Sprite = { w: 0, h: 0, frames: [new Uint8Array(0)] };

// ─────────────── time and chance ───────────────

export const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);
/** How far `t` has got from `a` to `b`, held at 0 before and 1 after. */
export const ramp = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Curves over 0 to 1. */
export const ease = {
  in: (u: number): number => u * u * u,
  out: (u: number): number => 1 - (1 - u) ** 3,
  inOut: (u: number): number => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  /** Overshoots by about a tenth, then settles. */
  back: (u: number): number => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
  bounce: (u: number): number => {
    if (u < 1 / 2.75) return 7.5625 * u * u;
    if (u < 2 / 2.75) return 7.5625 * (u - 1.5 / 2.75) ** 2 + 0.75;
    if (u < 2.5 / 2.75) return 7.5625 * (u - 2.25 / 2.75) ** 2 + 0.9375;
    return 7.5625 * (u - 2.625 / 2.75) ** 2 + 0.984375;
  },
};

/**
 * A repeatable "random" number from 0 to 1 for each whole number. Scenes use
 * this and never Math.random: the same moment must always draw the same
 * picture, and the table rules draw from that stream.
 */
export function rnd(n: number): number {
  let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ─────────────── lettering ───────────────

/** One size and finish of lettering. Make them once, at module level. */
export interface TextStyle {
  font: Font;
  /** Level, or levels from the top row to the bottom row. */
  shade: number | readonly number[];
  /** Dots of darkness cut around the letters, so they read over a picture. */
  halo?: number;
  /** Level of a shadow one dot down and right. */
  drop?: number;
}

/** Bright above and below a dark waist: the tables' chrome logo lettering. */
const CHROME = [15, 15, 15, 14, 13, 12, 9, 10, 11, 12, 14, 15, 15];

/** The house styles. Same letters everywhere, so the nine tables match. */
export const STYLE = {
  /** The word of the moment. */
  title: { font: DISPLAY, shade: CHROME, halo: 1 } as TextStyle,
  hot: { font: DISPLAY, shade: 15, halo: 1 } as TextStyle,
  bold: { font: BOLD, shade: [15, 15, 14, 13, 12, 12, 13, 14, 14], halo: 1 } as TextStyle,
  boldDim: { font: BOLD, shade: 9, halo: 1 } as TextStyle,
  small: { font: SMALL, shade: 13, halo: 1 } as TextStyle,
  smallDim: { font: SMALL, shade: 8, halo: 1 } as TextStyle,
  tiny: { font: TINY, shade: 12, halo: 1 } as TextStyle,
  tinyDim: { font: TINY, shade: 8, halo: 1 } as TextStyle,
  /** Numerals only. */
  score: { font: SCORE, shade: [15, 15, 15, 15, 14, 14, 13, 12, 11, 11, 12, 12, 13, 13, 14, 14], halo: 1 } as TextStyle,
  points: { font: MID, shade: [15, 15, 15, 14, 13, 12, 11, 11, 12, 13, 14, 14], halo: 1 } as TextStyle,
};

/** How the letters of a word arrive, one after another. */
export type Entrance = "drop" | "rise" | "type" | "fly";

const shadeAt = (shade: number | readonly number[], row: number, h: number): number =>
  typeof shade === "number" ? shade : shade[Math.min(shade.length - 1, Math.floor((row * shade.length) / h))];

/** Thresholds in 1/16 steps: turns a level of 6.5 into a mix of 6 and 7. */
const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16));

const round = (v: number): number => Math.floor(v + 0.5);

const TAU = Math.PI * 2;
/** Directions for one quarter of the compass, worked out once: an arctangent
 * for every dot of every picture is the dearest thing a scene can ask for. */
const FAR_X = 160;
const FAR_Y = 64;
const QUARTER = Float32Array.from({ length: FAR_X * FAR_Y }, (_, i) => Math.atan2(Math.floor(i / FAR_X), i % FAR_X) / TAU);

/** Which way a dot lies from a centre, in turns (0 to 1, clockwise from the
 * right). Whole dots only. */
function turnOf(dx: number, dy: number): number {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  let a = x < FAR_X && y < FAR_Y ? QUARTER[y * FAR_X + x] : Math.atan2(y, x) / TAU;
  if (dx < 0) a = 0.5 - a;
  return dy < 0 ? 1 - a : a;
}

/** The height of a corona's flames round the rim, filled in for each picture. */
const FLAMES = new Float32Array(256);

export class Dots {
  /** The picture being drawn, row by row. */
  readonly grid = new Uint8Array(DMD_COLS * DMD_ROWS);
  private spare = new Uint8Array(DMD_COLS * DMD_ROWS);

  /**
   * Something in this picture is flying at the panel (a slam), so the next one
   * is wanted in a sixtieth of a second, not a thirtieth.
   */
  rush = false;
  /** Dots of settled lettering that fell off the panel: simcheck wants none. */
  clipped = 0;

  // ─────────────── the whole panel ───────────────

  /** Start a new picture. */
  clear(level = 0): void {
    this.grid.fill(level);
    this.rush = false;
    this.clipped = 0;
  }

  /** Scale every dot: 0 is black, 1 leaves the picture alone. */
  fade(amount: number): void {
    if (amount >= 1) return;
    const { grid } = this;
    const k = Math.max(0, amount);
    for (let y = 0, i = 0; y < DMD_ROWS; y++)
      for (let x = 0; x < DMD_COLS; x++, i++)
        if (grid[i]) grid[i] = Math.floor(grid[i] * k + BAYER[((y & 3) << 2) | (x & 3)] * 0.9);
  }

  /** Lift every dot to at least `level`: a flash that the picture survives. */
  flash(level: number): void {
    const v = Math.min(15, round(level));
    if (v <= 0) return;
    const { grid } = this;
    for (let i = 0; i < grid.length; i++) if (grid[i] < v) grid[i] = v;
  }

  /** Move the whole picture. The edge dots stretch to fill the gap, so a
   * bright picture shows no black border. */
  shift(dx: number, dy: number): void {
    const ox = round(dx);
    const oy = round(dy);
    if (!ox && !oy) return;
    const { grid, spare } = this;
    spare.set(grid);
    for (let y = 0, i = 0; y < DMD_ROWS; y++) {
      const row = Math.min(DMD_ROWS - 1, Math.max(0, y - oy)) * DMD_COLS;
      for (let x = 0; x < DMD_COLS; x++, i++) grid[i] = spare[row + Math.min(DMD_COLS - 1, Math.max(0, x - ox))];
    }
  }

  /** Knock the picture about for a moment after an impact at time 0. */
  shake(t: number, dots = 2, forS = 0.25): void {
    if (t < 0 || t >= forS) return;
    const size = dots * (1 - t / forS);
    const beat = Math.floor(t * 40);
    this.shift((rnd(beat) - 0.5) * 2 * size, (rnd(beat + 77) - 0.5) * 2 * size);
  }

  // ─────────────── shapes ───────────────

  /** One dot. */
  plot(x: number, y: number, level: number, blend: Blend = OVER): void {
    const px = round(x);
    const py = round(y);
    if (px < 0 || px >= DMD_COLS || py < 0 || py >= DMD_ROWS) return;
    this.mix(py * DMD_COLS + px, level, blend);
  }

  /** One dot by index, with a fractional level dithered. */
  private mix(i: number, level: number, blend: Blend): void {
    const { grid } = this;
    const v = Math.floor(level + BAYER[((i >> 5) & 12) | (i & 3)]);
    if (blend === OVER) grid[i] = v < 0 ? 0 : v > 15 ? 15 : v;
    else if (blend === MAX) {
      if (v > grid[i]) grid[i] = v > 15 ? 15 : v;
    } else if (blend === ADD) {
      if (v > 0) grid[i] = grid[i] + v > 15 ? 15 : grid[i] + v;
    } else if (v > 0) grid[i] = grid[i] > v ? grid[i] - v : 0;
  }

  rect(x: number, y: number, w: number, h: number, level: number, blend: Blend = OVER): void {
    const x0 = Math.max(0, round(x));
    const x1 = Math.min(DMD_COLS, round(x + w));
    const y1 = Math.min(DMD_ROWS, round(y + h));
    for (let py = Math.max(0, round(y)); py < y1; py++)
      for (let px = x0; px < x1; px++) this.mix(py * DMD_COLS + px, level, blend);
  }

  /** A rectangle's outline, one dot thick. */
  box(x: number, y: number, w: number, h: number, level: number, blend: Blend = OVER): void {
    this.rect(x, y, w, 1, level, blend);
    this.rect(x, y + h - 1, w, 1, level, blend);
    this.rect(x, y + 1, 1, h - 2, level, blend);
    this.rect(x + w - 1, y + 1, 1, h - 2, level, blend);
  }

  /** A rectangle shaded from `top` to `bottom`. */
  gradient(x: number, y: number, w: number, h: number, top: number, bottom: number, blend: Blend = OVER): void {
    for (let r = 0; r < h; r++) this.rect(x, y + r, w, 1, lerp(top, bottom, h > 1 ? r / (h - 1) : 0), blend);
  }

  /** A line whose level runs from `v0` to `v1`: comets, sparks, rain. */
  line(x0: number, y0: number, x1: number, y1: number, v0: number, v1 = v0, blend: Blend = MAX): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    if (n > 400) return;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      this.plot(lerp(x0, x1, u), lerp(y0, y1, u), lerp(v0, v1, u), blend);
    }
  }

  /** A filled circle with a soft edge. */
  disc(cx: number, cy: number, r: number, level: number, blend: Blend = OVER): void {
    this.ring(cx, cy, r, r + 1, level, blend);
  }

  /** A circle's rim, `width` dots thick measured inwards from `r`. */
  ring(cx: number, cy: number, r: number, width: number, level: number, blend: Blend = OVER): void {
    if (r <= 0) return;
    const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + r + 1));
    const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + r + 1));
    for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= x1; x++) {
        const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        const cover = Math.min(clamp01(r + 0.5 - d), clamp01(d - (r - width) + 0.5));
        if (cover <= 0) continue;
        const i = y * DMD_COLS + x;
        if (cover >= 1) this.mix(i, level, blend);
        else if (blend === OVER) this.mix(i, lerp(this.grid[i], level, cover), OVER);
        else this.mix(i, level * cover, blend);
      }
  }

  /** A limb: thick line with round ends, radius `r0` to `r1`, soft edges. */
  limb(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, level: number, blend: Blend = OVER): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    const r = Math.max(r0, r1) + 1;
    const bottom = Math.min(DMD_ROWS - 1, Math.ceil(Math.max(y0, y1) + r));
    const right = Math.min(DMD_COLS - 1, Math.ceil(Math.max(x0, x1) + r));
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - r)); y <= bottom; y++)
      for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - r)); x <= right; x++) {
        const u = clamp01(((x - x0) * dx + (y - y0) * dy) / len2);
        const cover = clamp01(lerp(r0, r1, u) + 0.5 - Math.sqrt((x - x0 - dx * u) ** 2 + (y - y0 - dy * u) ** 2));
        if (cover <= 0) continue;
        const i = y * DMD_COLS + x;
        if (cover < 1 && blend === OVER) this.mix(i, lerp(this.grid[i], level, cover), OVER);
        else this.mix(i, level * cover, blend);
      }
  }

  /** Light that falls away from a point. */
  glow(cx: number, cy: number, r: number, level: number, blend: Blend = ADD): void {
    if (r <= 0 || level <= 0) return;
    const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + r));
    const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + r));
    for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
        const k = 1 - Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r;
        if (k > 0) this.mix(y * DMD_COLS + x, level * k * k, blend);
      }
  }

  /**
   * A lit ball. (`lx`, `ly`, `lz`) points at the light: z towards the viewer.
   * `skin` is a square sprite of the face, painted as if evenly lit.
   */
  sphere(
    cx: number, cy: number, r: number, level: number,
    lx: number, ly: number, lz: number,
    skin: Sprite = NO_SPRITE, ambient = 0.06,
  ): void {
    const len = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
    const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + r));
    const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + r));
    const face = skin.frames[0];
    for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
        const nx = (x - cx) / r;
        const ny = (y - cy) / r;
        const d2 = nx * nx + ny * ny;
        if (d2 > 1) continue;
        const lit = (nx * lx + ny * ly + Math.sqrt(1 - d2) * lz) / len;
        let v = level * (ambient + (1 - ambient) * clamp01(lit * 1.5));
        if (skin.w) {
          const sx = Math.min(skin.w - 1, Math.floor(((nx + 1) / 2) * skin.w));
          const sy = Math.min(skin.h - 1, Math.floor(((ny + 1) / 2) * skin.h));
          const s = face[sy * skin.w + sx];
          if (s !== CLEAR) v *= s / 15;
        }
        this.mix(y * DMD_COLS + x, v, OVER);
      }
  }

  /**
   * A beam of light: a wedge from a point, fading along its length. `from`
   * leaves off the first dots of the wedge, for a tail that starts wide.
   */
  beam(
    x: number, y: number, angle: number, halfAngle: number, length: number,
    v0: number, v1 = 0, blend: Blend = ADD, from = 0,
  ): void {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const edge = Math.tan(halfAngle);
    for (let py = 0; py < DMD_ROWS; py++)
      for (let px = 0; px < DMD_COLS; px++) {
        const along = (px - x) * dx + (py - y) * dy;
        if (along <= from || along > length) continue;
        const off = Math.abs((py - y) * dx - (px - x) * dy);
        const half = along * edge + 0.5;
        if (off < half) this.mix(py * DMD_COLS + px, lerp(v0, v1, along / length) * (1 - (off / half) ** 3), blend);
      }
  }

  /** A sunburst over the whole panel: `n` rays turning by `turn` radians. */
  rays(cx: number, cy: number, n: number, turn: number, level: number, hole = 0, blend: Blend = MAX): void {
    if (level <= 0) return;
    const ox = round(cx);
    const oy = round(cy);
    const by = (turn / TAU) * n;
    for (let y = 0; y < DMD_ROWS; y++)
      for (let x = 0; x < DMD_COLS; x++) {
        const a = turnOf(x - ox, y - oy) * n + by;
        const k = Math.abs(a - Math.floor(a) - 0.5) * 2;
        if (k < 0.5) continue;
        const d = Math.sqrt((x - ox) ** 2 + (y - oy) ** 2);
        if (d > hole) this.mix(y * DMD_COLS + x, level * Math.min(1, (k - 0.5) * 4) * Math.min(1, (d - hole) / 10), blend);
      }
  }

  /** Fire streaming off the rim of a black disc of radius `r`: an eclipse, a
   * sun, a burner seen from above. The flames reach about `reach` dots. */
  corona(cx: number, cy: number, r: number, t: number, level: number, reach = 30): void {
    const ox = round(cx);
    const oy = round(cy);
    // three slow waves round the rim, never quite in step
    for (let i = 0; i < 256; i++) {
      const a = (i / 256) * TAU;
      FLAMES[i] = 1 + 0.5 * Math.sin(a * 5 + t * 1.7) + 0.35 * Math.sin(a * 9 - t * 2.3) + 0.25 * Math.sin(a * 16 + t * 3.1);
    }
    const far = r + reach * 1.6;
    const y1 = Math.min(DMD_ROWS - 1, Math.ceil(oy + far));
    const x1 = Math.min(DMD_COLS - 1, Math.ceil(ox + far));
    for (let y = Math.max(0, Math.floor(oy - far)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(ox - far)); x <= x1; x++) {
        const q = Math.sqrt((x - ox) ** 2 + (y - oy) ** 2);
        const i = y * DMD_COLS + x;
        if (q < r) {
          this.grid[i] = 0;
          continue;
        }
        const flame = FLAMES[Math.floor(turnOf(x - ox, y - oy) * 256) & 255];
        const k = 1 - (q - r) / (reach * (0.55 + 0.45 * flame));
        if (k > 0) this.mix(i, level * k * k * (0.8 + 0.2 * flame) + (q < r + 1.2 ? level * 0.5 : 0), MAX);
      }
  }

  // ─────────────── things that fly ───────────────

  /**
   * An explosion `t` seconds old: `n` sparks with tails, falling at `gravity`
   * dots/s². Needs no memory: each spark's path is worked out from `seed`.
   */
  sparks(cx: number, cy: number, t: number, seed: number, n = 24, speed = 50, gravity = 60, life = 0.8, level = 15): void {
    if (t < 0 || t >= life) return;
    for (let i = 0; i < n; i++) {
      const a = (i + rnd(seed + i * 3)) * ((Math.PI * 2) / n);
      const v = speed * (0.35 + 0.65 * rnd(seed + i * 3 + 1));
      const last = life * (0.55 + 0.45 * rnd(seed + i * 3 + 2));
      if (t >= last) continue;
      const drag = (1 - Math.exp(-3 * t)) / 3;
      const before = Math.max(0, t - 0.09);
      const tail = (1 - Math.exp(-3 * before)) / 3;
      const x = cx + Math.cos(a) * v * drag;
      const y = cy + Math.sin(a) * v * drag + (gravity * t * t) / 2;
      const k = 1 - t / last;
      this.line(
        cx + Math.cos(a) * v * tail, cy + Math.sin(a) * v * tail + (gravity * before * before) / 2,
        x, y, level * k * 0.45, level * Math.min(1, k * 2),
      );
    }
  }

  /** Stars drifting at (vx, vy) dots/s in three depths, twinkling. */
  stars(t: number, seed: number, n: number, vx = 0, vy = 0, level = 9): void {
    for (let i = 0; i < n; i++) {
      const depth = 1 + (i % 3);
      const x = rnd(seed + i * 2) * 132 + vx * t * (depth / 3);
      const y = rnd(seed + i * 2 + 1) * 34 + vy * t * (depth / 3);
      const twinkle = 0.55 + 0.45 * Math.sin(t * (1.5 + rnd(seed + i) * 3) + i * 1.7);
      this.plot(x - Math.floor(x / 132) * 132 - 2, y - Math.floor(y / 34) * 34 - 1, (level * depth * twinkle) / 3, MAX);
    }
  }

  /** Streaks rushing along `angle`: speed, rain, a meteor shower. */
  streaks(t: number, seed: number, n: number, angle: number, speed: number, length: number, level = 12): void {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (let i = 0; i < n; i++) {
      const k = 0.5 + 0.5 * rnd(seed + i * 3);
      const along = rnd(seed + i * 3 + 1) * 240 + t * speed * k;
      const a = along - Math.floor(along / 240) * 240 - 120;
      const across = (rnd(seed + i * 3 + 2) - 0.5) * 150;
      const x = 64 + dx * a - dy * across;
      const y = 16 + dy * a + dx * across;
      if (x < -60 || x > 188 || y < -60 || y > 92) continue;
      this.line(x - dx * length * k, y - dy * length * k, x, y, 0, level * k);
    }
  }

  /**
   * Bulbs chasing round the edge of the panel, like a theatre front. Draw them
   * before the words. `lit` is how many still work, 0 to 1: bring it down and
   * they go out one at a time.
   */
  marquee(t: number, level = 13, gap = 4, lit = 1): void {
    const lap = (DMD_COLS + DMD_ROWS) * 2 - 4;
    const step = Math.floor(t * 14);
    for (let i = 0; i < lap; i++) {
      const phase = (((i - step) % gap) + gap) % gap;
      if (phase > 1 || (lit < 1 && rnd(i + 900) >= lit)) continue;
      const right = i - DMD_COLS + 1;
      const under = i - (DMD_COLS + DMD_ROWS - 2);
      const v = phase ? level / 2 : level;
      if (right <= 0) this.plot(i, 0, v);
      else if (under <= 0) this.plot(DMD_COLS - 1, right, v);
      else if (under < DMD_COLS) this.plot(DMD_COLS - 1 - under, DMD_ROWS - 1, v);
      else this.plot(0, lap - i, v);
    }
  }

  // ─────────────── sprites ───────────────

  /** Draw a sprite with its top left corner at (x, y). `gain` brightens it. */
  sprite(s: Sprite, x: number, y: number, frame = 0, blend: Blend = OVER, gain = 0, flip = false): void {
    const src = s.frames[frameOf(s, frame)];
    const ox = round(x);
    const oy = round(y);
    const { w, h } = s;
    for (let r = Math.max(0, -oy); r < h && r + oy < DMD_ROWS; r++)
      for (let c = Math.max(0, -ox); c < w && c + ox < DMD_COLS; c++) {
        const v = src[r * w + (flip ? w - 1 - c : c)];
        if (v !== CLEAR) this.mix((r + oy) * DMD_COLS + c + ox, v + gain, blend);
      }
  }

  /** Darken a sprite's outline, `halo` dots wide, so it stands off the picture.
   * Then draw the sprite itself in the same place. */
  carve(s: Sprite, x: number, y: number, frame = 0, halo = 1, level = 0, flip = false): void {
    const src = s.frames[frameOf(s, frame)];
    const ox = round(x);
    const oy = round(y);
    const { w, h } = s;
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) {
        const i = r * w + (flip ? w - 1 - c : c);
        if (src[i] === CLEAR) continue;
        // only the rim can darken anything that the sprite will not cover
        if (r > 0 && r < h - 1 && c > 0 && c < w - 1 && src[i - 1] !== CLEAR && src[i + 1] !== CLEAR && src[i - w] !== CLEAR && src[i + w] !== CLEAR) continue;
        this.cutDot(ox + c, oy + r, halo, level);
      }
  }

  /** Set the dots within `halo` of one dot: this runs for every dot of every
   * letter, so it is kept plain. */
  private cutDot(x: number, y: number, halo: number, level: number): void {
    const { grid } = this;
    const x0 = Math.max(0, x - halo);
    const x1 = Math.min(DMD_COLS - 1, x + halo);
    const y1 = Math.min(DMD_ROWS - 1, y + halo);
    for (let py = Math.max(0, y - halo); py <= y1; py++)
      for (let i = py * DMD_COLS + x0, end = py * DMD_COLS + x1; i <= end; i++) grid[i] = level;
  }

  /** Draw a sprite about its centre, scaled and turned. */
  stamp(s: Sprite, cx: number, cy: number, scale = 1, angle = 0, frame = 0, blend: Blend = OVER, gain = 0): void {
    if (scale <= 0 || !s.w) return;
    const src = s.frames[frameOf(s, frame)];
    const reach = (Math.sqrt(s.w * s.w + s.h * s.h) / 2) * scale + 1;
    const cos = Math.cos(angle) / scale;
    const sin = Math.sin(angle) / scale;
    const y1 = Math.min(DMD_ROWS - 1, Math.ceil(cy + reach));
    const x1 = Math.min(DMD_COLS - 1, Math.ceil(cx + reach));
    for (let y = Math.max(0, Math.floor(cy - reach)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(cx - reach)); x <= x1; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const sx = Math.floor(dx * cos + dy * sin + s.w / 2);
        const sy = Math.floor(dy * cos - dx * sin + s.h / 2);
        if (sx < 0 || sy < 0 || sx >= s.w || sy >= s.h) continue;
        const v = src[sy * s.w + sx];
        if (v !== CLEAR) this.mix(y * DMD_COLS + x, v + gain, blend);
      }
  }

  // ─────────────── words ───────────────

  /** Words with their left edge at x. Returns where the next letter would go.
   * A small letter prints as its capital, unlit: "MOth" has two to go. */
  print(str: string, x: number, y: number, style: TextStyle): number {
    const ox = round(x);
    const oy = round(y);
    const halo = style.halo ?? 0;
    if (halo) this.letters(str, ox, oy, style, 0, halo);
    if (style.drop) this.letters(str, ox + 1, oy + 1, style, style.drop, 0);
    return this.letters(str, ox, oy, style, -1, 0);
  }

  /** Words centred on `cx`. Lines too wide for the panel start at the left. */
  printC(str: string, cx: number, y: number, style: TextStyle): void {
    const w = widthOf(str, style);
    this.print(str, w >= DMD_COLS ? 0 : round(cx - w / 2), y, style);
  }

  /** Words ending at `right` (the first column after the last letter). */
  printR(str: string, right: number, y: number, style: TextStyle): void {
    this.print(str, right - widthOf(str, style), y, style);
  }

  private letters(str: string, x: number, y: number, style: TextStyle, flat: number, halo: number): number {
    const { font, shade } = style;
    for (let i = 0; i < str.length; i++) {
      const g = font.glyphs[str[i]];
      if (!g) {
        x += font.space + font.gap;
        continue;
      }
      this.glyph(g, x, y, shade, font.h, flat < 0 && str[i] >= "a" && str[i] <= "z" ? UNLIT : flat, halo);
      x += g.w + font.gap;
    }
    return x;
  }

  /** `flat` below 0 uses the shading; `halo` above 0 cuts instead of lighting. */
  private glyph(g: Glyph, x: number, y: number, shade: number | readonly number[], h: number, flat: number, halo: number): void {
    if (x >= DMD_COLS + 2 || x + g.w < -2 || y >= DMD_ROWS + 2 || y + g.h < -2) {
      this.clipped++;
      return;
    }
    const { grid } = this;
    for (let r = 0; r < g.h; r++) {
      const v = flat < 0 ? shadeAt(shade, r, h) : flat;
      for (let c = 0; c < g.w; c++) {
        if (!g.on[r * g.w + c]) continue;
        if (halo) this.cutDot(x + c, y + r, halo, 0);
        else if (x + c >= 0 && x + c < DMD_COLS && y + r >= 0 && y + r < DMD_ROWS) grid[(y + r) * DMD_COLS + x + c] = v;
        else if (r < h) this.clipped++; // a comma may lose its tail
      }
    }
  }

  /** Centred words whose letters arrive one by one, `t` seconds in. */
  enter(str: string, cx: number, y: number, style: TextStyle, t: number, how: Entrance = "drop", stagger = 0.035): void {
    const { font, shade } = style;
    const w = widthOf(str, style);
    let x = w >= DMD_COLS ? 0 : round(cx - w / 2);
    y = round(y);
    for (let i = 0; i < str.length; i++) {
      const g = font.glyphs[str[i]];
      if (!g) {
        x += font.space + font.gap;
        continue;
      }
      const u = clamp01((t - i * stagger) / 0.22);
      let dx = 0;
      let dy = 0;
      if (how === "drop") dy = -(y + font.h + 2) * (1 - ease.bounce(u));
      else if (how === "rise") dy = (DMD_ROWS + 2 - y) * (1 - ease.back(u));
      else if (how === "fly") dx = (DMD_COLS + 4) * (1 - ease.out(u));
      if (u > 0) {
        const before = this.clipped;
        if (style.halo) this.glyph(g, x + round(dx), y + round(dy), shade, font.h, 0, style.halo);
        this.glyph(g, x + round(dx), y + round(dy), shade, font.h, how === "type" && u < 0.5 ? 15 : -1, 0);
        if (u < 1) this.clipped = before; // still on its way in
      }
      x += g.w + font.gap;
    }
  }

  /**
   * Words about a centre point at any size: 2 doubles every dot. `flat` is one
   * level for the whole word; `slant` leans it (0.3 is italic).
   */
  printZoom(str: string, cx: number, cy: number, style: TextStyle, scale: number, flat = -1, slant = 0): void {
    if (scale <= 0) return;
    if (style.halo && flat !== 0) {
      this.printZoom(str, cx - 1, cy, style, scale, 0, slant);
      this.printZoom(str, cx + 1, cy, style, scale, 0, slant);
      this.printZoom(str, cx, cy - 1, style, scale, 0, slant);
      this.printZoom(str, cx, cy + 1, style, scale, 0, slant);
    }
    const { font, shade } = style;
    let x = cx - (widthOf(str, style) * scale) / 2;
    const top = cy - (font.h * scale) / 2;
    const y0 = Math.max(0, round(top));
    for (let i = 0; i < str.length; i++) {
      const g = font.glyphs[str[i]];
      if (g) {
        const y1 = Math.min(DMD_ROWS, round(top + g.h * scale));
        for (let y = y0; y < y1; y++) {
          const r = Math.min(g.h - 1, Math.floor((y + 0.5 - top) / scale));
          if (r < 0) continue;
          const v = flat < 0 ? shadeAt(shade, r, font.h) : flat;
          const lean = slant * (cy - y);
          const x1 = Math.min(DMD_COLS, round(x + lean + g.w * scale));
          for (let px = Math.max(0, round(x + lean)); px < x1; px++) {
            const c = Math.min(g.w - 1, Math.max(0, Math.floor((px + 0.5 - x - lean) / scale)));
            if (g.on[r * g.w + c]) this.grid[y * DMD_COLS + px] = v;
          }
        }
      }
      x += ((g ? g.w : font.space) + font.gap) * scale;
    }
  }

  /**
   * A word that flies out of the glass and hits the panel: big, then home in
   * 0.13 s, white for a moment as it lands. Follow with `shake(t - SLAM_S)`.
   */
  slam(str: string, cx: number, y: number, style: TextStyle, t: number): void {
    this.impact(t);
    if (t < 0) return;
    if (t < SLAM_S) {
      const u = t / SLAM_S;
      this.printZoom(str, cx, y + style.font.h / 2, style, lerp(3.4, 1, u * u), lerp(5, 15, u));
      return;
    }
    this.printC(str, cx, y, style);
    if (t < SLAM_S + 0.07) {
      const w = widthOf(str, style);
      this.letters(str, w >= DMD_COLS ? 0 : round(cx - w / 2), round(y), style, 15, 0);
    }
  }

  /** A slam that stays bigger than life: `scale` times the size of its face,
   * about a centre point. For one digit or a very short word. */
  punch(str: string, cx: number, cy: number, style: TextStyle, scale: number, t: number): void {
    this.impact(t);
    if (t < 0) return;
    const u = clamp01(t / SLAM_S);
    this.printZoom(str, cx, cy, style, lerp(scale + 3.5, scale, u * u), t < SLAM_S + 0.07 ? 15 : -1);
  }

  private impact(t: number): void {
    if (t > -0.034 && t < SLAM_S) this.rush = true;
  }

  /**
   * Light running across a word, left to right, as `u` goes from 0 to 1. Call
   * it with the same text, place and style as the `printC` or `slam` that drew
   * the word. Only the letters catch it, never the picture behind them.
   */
  shine(str: string, cx: number, y: number, style: TextStyle, u: number, gain = 9): void {
    if (u <= 0 || u >= 1) return;
    const { grid } = this;
    const { font } = style;
    const w = widthOf(str, style);
    const oy = round(y);
    let x = w >= DMD_COLS ? 0 : round(cx - w / 2);
    const at = lerp(x - SHINE, x + w + SHINE + font.h / 2, u);
    for (let i = 0; i < str.length; i++) {
      const g = font.glyphs[str[i]];
      if (g && x + g.w + SHINE + font.h > at && x - SHINE < at)
        for (let r = Math.max(0, -oy); r < g.h && r + oy < DMD_ROWS; r++)
          for (let c = Math.max(0, -x); c < g.w && c + x < DMD_COLS; c++) {
            const k = 1 - Math.abs(x + c - at + r / 2) / SHINE;
            if (k <= 0 || !g.on[r * g.w + c]) continue;
            const p = (r + oy) * DMD_COLS + c + x;
            grid[p] = Math.min(15, grid[p] + round(gain * k));
          }
      x += (g ? g.w : font.space) + font.gap;
    }
  }
}

/** Level of a letter still to be lit. */
const UNLIT = 6;

/** Half the width of the band of light in `shine`. */
const SHINE = 13;

/** When a slammed word lands. */
export const SLAM_S = 0.13;

const frameOf = (s: Sprite, frame: number): number => {
  const n = s.frames.length;
  const f = Math.floor(frame) % n;
  return f < 0 ? f + n : f;
};

/** Width of a line in dots. */
export function widthOf(str: string, style: TextStyle): number {
  const { font } = style;
  let w = 0;
  for (let i = 0; i < str.length; i++) w += (font.glyphs[str[i]]?.w ?? font.space) + font.gap;
  return Math.max(0, w - font.gap);
}

/** The first of these styles in which the line fits `room` dots, else the last. */
export function fit(str: string, room: number, styles: readonly TextStyle[]): TextStyle {
  for (const style of styles) if (widthOf(str, style) <= room) return style;
  return styles[styles.length - 1];
}

const TITLES = [STYLE.title, STYLE.bold, STYLE.small, STYLE.tiny];
const LINES = [STYLE.bold, STYLE.small, STYLE.tiny];
const NUMBERS = [STYLE.score, STYLE.points, STYLE.small, STYLE.tiny];

/** The biggest house style for a headline, a second line, or a number. */
export const titleFor = (str: string, room = 126): TextStyle => fit(str, room, TITLES);
export const lineFor = (str: string, room = 126): TextStyle => fit(str, room, LINES);
export const numberFor = (str: string, room = 126): TextStyle => fit(str, room, NUMBERS);
