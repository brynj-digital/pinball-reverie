import type { RequestState } from "../../../game/smallhours";
import rules from "../../../../design/tables/smallhours/rules.json";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, MAX, OVER, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor, widthOf, type Dots,
} from "../Dots";
import { award, prize, steelBall } from "../shared";

/**
 * Small Hours on the display: the rooftop station, its apparatus, the city
 * listening and the cat. Equipment, never performers (BRIEF section 0).
 * Sprites are in design/dmd-scenes/smallhours.svg; whatever has to turn, zoom
 * or catch the light is drawn here.
 */

const TAU = Math.PI * 2;
type Art = Shot["art"];

// ─────────────── the furniture ───────────────

/** The five pictures of `blocks`: where the windows are, two dots square and
 * four rows apart, and how far the roofs of the street are let down. */
const BLOCKS = [
  { x: 4, y: 15, cols: 4, rows: 4, step: 4 },
  { x: 7, y: 10, cols: 2, rows: 5, step: 5 },
  { x: 4, y: 18, cols: 4, rows: 3, step: 4 },
  { x: 4, y: 14, cols: 4, rows: 4, step: 4 },
  { x: 4, y: 22, cols: 4, rows: 2, step: 4 },
];
const STREET = [3, 4, 1, 0, 2, 3, 1, 4, 0, 1, 2, 4];
const DROP = [0, 1, 2, 0, 1, 3, 0, 2, 2, 1, 0, 1];

/**
 * A street of roofs with its tops about `y`, `scroll` dots along. `lit` is the
 * share of windows alight behind the `edge` of a wave and `ahead` the share in
 * front of it; the block under the edge jumps by `hop`. `gain` dims the walls.
 */
function street(d: Dots, art: Art, scroll: number, y: number, lit: number, gain = 0, glow = 13, edge = 999, ahead = lit, hop = 0): void {
  const blocks = art("blocks");
  const first = Math.floor(scroll / 24);
  for (let i = first; i * 24 - scroll < 128; i++) {
    const k = ((i % 12) + 12) % 12;
    const kind = STREET[k];
    const x = Math.round(i * 24 - scroll);
    const near = (x + 12 - edge) / 15;
    const top = Math.round(y + DROP[k] - hop * Math.exp(-near * near));
    d.sprite(blocks, x, top, kind, 0, gain);
    const w = BLOCKS[kind];
    for (let r = 0; r < w.rows; r++)
      for (let c = 0; c < w.cols; c++) {
        const wx = x + w.x + c * w.step;
        const seed = rnd(k * 97 + r * 13 + c * 5);
        if (seed < (wx < edge ? lit : ahead)) d.rect(wx, top + w.y + r * 4, 2, 2, glow - 4 * rnd(k * 31 + r * 7 + c));
      }
  }
}

/** The far side of town, drifting. */
function farTown(d: Dots, art: Art, scroll: number, y: number, gain = 0): void {
  const far = art("far");
  const x = -(((scroll % 128) + 128) % 128);
  d.sprite(far, x, y, 0, 0, gain);
  d.sprite(far, x + 128, y, 0, 0, gain);
}

/** Rings of signal leaving a point, `gap` dots apart, fading as they go.
 * `since` is when the first one left. */
function signal(d: Dots, cx: number, cy: number, since: number, level: number, speed = 60, gap = 16, width = 2, reach = 110): void {
  if (since <= 0) return;
  const out = since * speed;
  for (let r = out % gap; r < reach && r <= out; r += gap) d.ring(cx, cy, r, width, level * (1 - r / reach), MAX);
}

/**
 * The lattice mast: feet at `foot`, beacon at `top`, `half` dots either side
 * at the ground. `charge` is the height of a pulse of current climbing it.
 */
function mast(d: Dots, cx: number, top: number, foot: number, half: number, level: number, charge = 999): void {
  let y = foot;
  let w = half;
  while (y > top + 2) {
    const up = Math.max(top, y - Math.max(3, w * 1.5));
    const next = lerp(1, half, (up - top) / (foot - top));
    const near = ((y + up) / 2 - charge) / 5;
    const hot = 15 * Math.exp(-near * near);
    d.line(cx - w, y, cx + next, up, level * 0.6 + hot);
    d.line(cx + w, y, cx - next, up, level * 0.45 + hot);
    d.line(cx - next, up, cx + next, up, level * 0.7 + hot);
    d.line(cx - w, y, cx - next, up, level + hot);
    d.line(cx + w, y, cx + next, up, level * 0.75 + hot);
    y = up;
    w = next;
  }
}

/** The lamp at the top of the mast, `on` 0 to 1. */
function beacon(d: Dots, x: number, y: number, on: number, size = 1): void {
  d.glow(x, y, 20 * size, 11 * on, ADD);
  d.disc(x, y, 2.4 * size, 5 + 10 * on);
  if (on > 0.5) {
    d.line(x - 9 * size, y, x, y, 0, 15 * on);
    d.line(x, y, x + 9 * size, y, 15 * on, 0);
    d.line(x, y - 9 * size, x, y, 0, 15 * on);
  }
}

/**
 * The big ribbed microphone in its yoke, worked out dot by dot so it can come
 * right up to the glass: 30 dots wide at size 1. `sheen` is where the light
 * runs down it, -1 left to 1 right.
 */
function microphone(d: Dots, cx: number, cy: number, size: number, sheen: number): void {
  const w = 10.6 * size;
  const h = 13.6 * size;
  const y1 = Math.min(31, Math.ceil(cy + 19 * size));
  const x1 = Math.min(127, Math.ceil(cx + 15.5 * size));
  const x0 = Math.max(0, Math.floor(cx - 15.5 * size));
  for (let y = Math.max(0, Math.floor(cy - h - 1)); y <= y1; y++) {
    const ny = (y - cy) / h;
    const ay = Math.abs(ny);
    const ay3 = ay * ay * ay;
    const dy = (y - cy) / size;
    const shade = 1.05 - (ny + 0.5) * (ny + 0.5) * 0.32;
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / w;
      const ax = nx < 0 ? -nx : nx;
      const edge = ax * ax * ax + ay3;
      if (edge > 1) {
        if (edge <= 1.16) {
          d.plot(x, y, 0);
          continue;
        }
        // the yoke: a hoop from knob to knob, a collar and a stem
        const dx = (x - cx) / size;
        if (dy > -1) {
          const hoop = Math.abs(Math.sqrt(dx * dx * 1.18 + dy * dy) - 15.4);
          if (hoop < 1.5) {
            d.plot(x, y, 10.5 - 3.5 * nx - 3 * hoop);
            continue;
          }
        }
        if (dy > 15.5 && dx > -2.5 && dx < 2.5) d.plot(x, y, 12 - 3 * (dx + 1.5));
        else if (dy > -2.6 && dy < 2.6 && dx > -15 && dx < 15) d.plot(x, y, 13 - 2 * Math.abs(dy + 1.5));
        continue;
      }
      const light = shade - (nx + 0.42) * (nx + 0.42) * 0.75;
      const off = nx < sheen ? sheen - nx : nx - sheen;
      const run = off < 0.2 ? 1 - off * 5 : 0;
      // the badge with the station's rings on it, and the band it sits on
      const dx = (x - cx) / size;
      const q = dx * dx + dy * dy;
      if (q < 20) {
        d.plot(x, y, q < 1.3 ? 15 : q < 5.5 ? 2 : q < 13.5 ? 14 : 1);
        continue;
      }
      if (ay < 0.18) {
        d.plot(x, y, (ay > 0.12 ? 1 : 4) + 4 * light + 6 * run);
        continue;
      }
      // the ribs sag a little in the middle, as if seen from above
      const rib = (ny - 0.08 * nx * nx + 2) * 4.3;
      const f = rib - Math.floor(rib);
      if (f < 0.34) d.plot(x, y, 1 + 2 * run);
      else d.plot(x, y, (4 + 12 * light) * (1.1 - 0.3 * f) + 6 * run + (nx > 0.72 ? 3 : 0));
    }
  }
}

/**
 * A record, label and all. `turn` is how far round it is; `wide` squashes it
 * from side to side as it flips over (1 flat on, 0 edge on).
 */
function record(d: Dots, cx: number, cy: number, r: number, turn: number, wide = 1, label = 0.4, dim = 1): void {
  const rx = r * Math.max(0.06, Math.abs(wide));
  const y1 = Math.min(31, Math.ceil(cy + r));
  const x1 = Math.min(127, Math.ceil(cx + rx));
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= x1; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / r;
      const q = Math.sqrt(nx * nx + ny * ny);
      if (q > 1) continue;
      let v: number;
      if (q < label) {
        // the label: paper, with a darker ring that turns
        v = q > label - 1.1 / r ? 8 : 14;
      } else if (q > 1 - 1.3 / r) v = 9;
      else {
        const groove = q * r * 0.5;
        v = groove - Math.floor(groove) < 0.5 ? 2 : 4;
        // two fans of light stand still as it turns; a third goes round with it
        const fan = Math.abs(nx * 0.72 + ny * 0.7) / q;
        if (fan > 0.84) v += (fan - 0.84) * 62;
        const spin = (nx * cos + ny * sin) / q;
        if (spin > 0.93) v += 4;
      }
      d.plot(x, y, v * dim);
    }
  if (r * label < 6) d.disc(cx, cy, 0.8, 0);
}

/** One letter of the slam face, flat, as wide and tall as you like: for
 * labels that turn over. */
function letter(d: Dots, ch: string, cx: number, cy: number, sx: number, sy: number, level: number, font = STYLE.title.font): void {
  const g = font.glyphs[ch];
  if (!g || sx <= 0.05) return;
  const x0 = Math.round(cx - (g.w * sx) / 2);
  const y0 = Math.round(cy - (g.h * sy) / 2);
  const w = Math.round(g.w * sx);
  const h = Math.round(g.h * sy);
  for (let y = 0; y < h; y++) {
    const r = Math.min(g.h - 1, Math.floor((y + 0.5) / sy));
    for (let x = 0; x < w; x++) if (g.on[r * g.w + Math.min(g.w - 1, Math.floor((x + 0.5) / sx))]) d.plot(x0 + x, y0 + y, level);
  }
}

/** A pickup arm from its pivot to the needle. */
function arm(d: Dots, px: number, py: number, x: number, y: number, level = 13): void {
  d.limb(px, py, 2, x, y, 1.6, 0);
  d.limb(px, py, 1, x, y, 0.5, level);
  const len = Math.sqrt((x - px) ** 2 + (y - py) ** 2) || 1;
  const ux = (x - px) / len;
  const uy = (y - py) / len;
  d.limb(x - ux * 6, y - uy * 6, 2.6, x, y, 2, 0);
  d.limb(x - ux * 6, y - uy * 6, 1.6, x, y, 1.1, 15);
  d.disc(px, py, 3.6, 0);
  d.disc(px, py, 2.8, 9);
  d.disc(px - 0.5, py - 0.5, 1.2, 15);
}

/** The ON AIR sign about a centre, `on` 0 to 1. At size 2 it is the panel. */
function onAirSign(d: Dots, cx: number, cy: number, size: number, on: number): void {
  const w = 27 * size;
  const h = 7.9 * size;
  if (on > 0.3) d.glow(cx, cy, 62 * size, 9 * on, ADD);
  d.rect(cx - w, cy - h + 1, w * 2, h * 2 - 2, 0);
  d.rect(cx - w + 1, cy - h, w * 2 - 2, h * 2, 0);
  d.gradient(cx - w + 2, cy - h + 2, w * 2 - 4, h * 2 - 4, 2 + 5 * on, 1 + 3 * on);
  d.rect(cx - w + 2, cy - h, w * 2 - 4, 1, 8 + 7 * on);
  d.rect(cx - w + 2, cy + h - 1, w * 2 - 4, 1, 4 + 6 * on);
  d.rect(cx - w, cy - h + 2, 1, h * 2 - 4, 7 + 7 * on);
  d.rect(cx + w - 1, cy - h + 2, 1, h * 2 - 4, 4 + 6 * on);
  d.plot(cx - w + 1, cy - h + 1, 9 + 6 * on);
  d.plot(cx + w - 2, cy - h + 1, 6 + 6 * on);
  d.plot(cx - w + 1, cy + h - 2, 6 + 6 * on);
  d.plot(cx + w - 2, cy + h - 2, 5 + 5 * on);
  d.printZoom("ON AIR", cx, cy, on > 0.1 ? SIGN_ON : SIGN_OFF, size, 4 + 11 * on);
}
const SIGN_ON = { font: STYLE.title.font, shade: 15, halo: 1 };
const SIGN_OFF = { font: STYLE.title.font, shade: 4 };

/** Snow on the glass: `share` of the dots lit, in short dashes. */
function snow(d: Dots, t: number, level: number, share: number, y0 = 0, y1 = 32): void {
  const beat = Math.floor(t * 24) * 5741;
  for (let y = y0; y < y1; y++)
    for (let x = 0; x < 128; x += 2) {
      const r = rnd(beat + y * 64 + (x >> 1));
      if (r >= share) continue;
      const v = (level * (0.35 + 0.65 * rnd(beat + y * 64 + x + 9000)));
      d.plot(x, y, v, MAX);
      if (r < share * 0.6) d.plot(x + 1, y, v, MAX);
    }
}

/** A voice on the line, right across the panel: `amp` dots high about `cy`. */
function trace(d: Dots, cy: number, amp: number, t: number, level: number, rough = 0): void {
  let last = cy;
  const beat = Math.floor(t * 30) * 131;
  for (let x = 0; x < 128; x++) {
    const swell = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.045 + t * 2.6));
    let y = cy + amp * swell * Math.sin(x * 0.33 - t * 26);
    if (rough) y += (rnd(beat + x) - 0.5) * 2 * rough;
    d.line(x - 1, last + 1, x, y + 1, level * 0.45);
    d.line(x - 1, last, x, y, level);
    last = y;
  }
}

/** A crotchet or a pair of quavers, its top left at (x, y). */
function note(d: Dots, x: number, y: number, pair: boolean, level: number): void {
  d.rect(x - 1, y + 5, 3, 2, level);
  d.rect(x + 1, y, 1, 6, level);
  if (pair) {
    d.rect(x + 1, y, 6, 2, level);
    d.rect(x + 6, y, 1, 6, level);
    d.rect(x + 4, y + 5, 3, 2, level);
  } else d.rect(x + 2, y + 1, 2, 2, level * 0.8);
}

/** Notes drifting up from a loudspeaker. */
function notes(d: Dots, x: number, y: number, t: number, n: number, level = 14, spread = 40): void {
  for (let i = 0; i < n; i++) {
    const k = t * 0.9 + i / n;
    const life = k - Math.floor(k);
    const seed = i * 7 + Math.floor(k) * 31;
    if (t * 0.9 < life) continue;
    note(d, x + (rnd(seed) - 0.3) * spread * life + Math.sin(life * 9 + i) * 2, y - life * 26, i % 2 === 0, level * (1 - life * life));
  }
}

/** A moon worth sitting in front of. */
function moon(d: Dots, cx: number, cy: number, r: number, level: number): void {
  d.glow(cx, cy, r * 2.4, level * 0.5);
  d.sphere(cx, cy, r, level, -0.35, -0.4, 0.85);
  d.disc(cx - r * 0.35, cy - r * 0.3, r * 0.2, level * 0.72);
  d.disc(cx + r * 0.3, cy - r * 0.45, r * 0.13, level * 0.72);
  d.disc(cx + r * 0.25, cy + r * 0.25, r * 0.24, level * 0.66);
}

/** The sun of the painted table: bands of light round a white heart. */
function sunrise(d: Dots, cx: number, cy: number, size: number, t: number, level: number, rays = level * 0.5): void {
  d.rays(cx, cy, 16, t * 0.5, rays, 12 * size);
  for (let i = SUN.length - 1; i >= 0; i--) d.disc(cx, cy, (SUN[i] + 0.7 * Math.sin(t * 5 - i)) * size, level * SUN_LEVEL[i]);
}
const SUN = [7, 12, 17.5, 24];
const SUN_LEVEL = [1, 0.74, 0.55, 0.38];

/** Push the picture back where words are to stand, `half` dots either side of
 * `cx`, `u` seconds after they come. The rest of it stays lit and alive. */
function makeRoom(d: Dots, u: number, cx: number, half: number, to = 0.3): void {
  if (u <= 0) return;
  const { grid } = d;
  const a = ramp(u, 0, 0.1);
  for (let x = 0; x < 128; x++) {
    const k = lerp(1, lerp(to, 0.9, ramp(Math.abs(x - cx), half, half + 9)), a);
    for (let y = 0, i = x; y < 32; y++, i += 128) if (grid[i]) grid[i] = grid[i] * k + MESH[((y & 3) << 2) | (x & 3)];
  }
}
/** Dithers what `makeRoom` leaves, in the pattern of the panel's own fades. */
const MESH = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 17);

/** An award across the middle, with room made for its words as they change. */
function awardOver(d: Dots, s: Shot, u: number, to = 0.3): void {
  const title = widthOf(s.caption, titleFor(s.caption));
  const wide = s.points
    ? lerp(title, Math.max(widthOf(s.caption, lineFor(s.caption)), widthOf(s.points, numberFor(s.points))), ramp(u, 0.34, 0.44))
    : Math.max(title, widthOf(s.sub, lineFor(s.sub)));
  makeRoom(d, u, 64, wide / 2 + 2, to);
  award(d, s, u);
}

/** Current jumping between two points: a new path twenty times a second. */
function bolt(d: Dots, x0: number, y0: number, x1: number, y1: number, t: number, seed: number, level: number): void {
  const beat = Math.floor(t * 20) * 53 + seed;
  const n = 5;
  let x = x0;
  let y = y0;
  for (let i = 1; i <= n; i++) {
    const off = i < n ? (rnd(beat + i) - 0.5) * 0.7 : 0;
    const nx = lerp(x0, x1, i / n) - (y1 - y0) * off;
    const ny = lerp(y0, y1, i / n) + (x1 - x0) * off;
    d.line(x, y, nx, ny, level);
    x = nx;
    y = ny;
  }
}

// ─────────────── the video mode ───────────────

/** How long the instructions stay up, s. */
const BRIEF_S = 0.8;
/** And how long the buttons stay named along the foot after that, s. */
const REMIND_S = 1.9;
/** How long a verdict keeps the bubble before the next request takes it. */
const VERDICT_S = 0.3;
const DISC_X = 78;
const DISC_R = 13.6;
/** The pickup arm: where it turns, how long it is, and its angle at rest and
 * with the needle at the edge of the record. */
const PIVOT_X = 110;
const PIVOT_Y = 3;
const ARM = 29;
const ARM_REST = 1.42;
const ARM_DOWN = 2.3;
const INK = { font: STYLE.small.font, shade: 0 };
const SUBS = [STYLE.small, STYLE.tiny];

/** What the caller wants, in a bubble, with an arrow on the side of the
 * flipper that cues it. */
function bubble(d: Dots, x: number, want: "left" | "right", t: number, level: number): void {
  speech(d, x, level);
  const left = want === "left";
  const pop = 1 + 0.5 * Math.max(0, 1 - t / 0.1);
  d.printC("PLAY", x + 20, 2, INK);
  letter(d, left ? "A" : "B", x + 20, 19.5, 1.5 * pop, 1.5 * pop, 0);
  const nudge = Math.floor(t * 6) % 2;
  for (let i = 0; i < 5; i++) d.rect(left ? x + 4 + i - nudge : x + 35 - i + nudge, 19 - i, 1, i * 2 + 1, 0);
}

function speech(d: Dots, x: number, level: number): void {
  d.rect(x + 2, 0, 36, 31, level);
  d.rect(x + 1, 1, 38, 29, level);
  d.rect(x, 2, 40, 27, level);
  for (let i = 0; i < 6; i++) d.rect(x + 40 + i, 13 + i * 0.5, 1, 7 - i, level); // its tail points at the record
  d.rect(x + 2, 0, 36, 1, 15);
  d.rect(x, 2, 1, 27, 15);
}

/** The requests in order down the right hand edge: played, now, to come. */
function runningOrder(d: Dots, g: RequestState, judged: number): void {
  for (let i = 0; i < g.required.length; i++) {
    const y = 1 + i * 6;
    const ch = g.required[i] === "left" ? "A" : "B";
    if (i < judged) {
      if (g.results[i]) {
        d.line(120, y + 2, 122, y + 4, 13);
        d.line(122, y + 4, 126, y, 13);
      } else {
        d.line(121, y, 125, y + 4, 5);
        d.line(125, y, 121, y + 4, 5);
      }
    } else if (i === judged) {
      d.rect(118, y - 1, 10, 7, 14);
      letter(d, ch, 123, y + 2.5, 1, 1, 0, STYLE.tiny.font);
    } else letter(d, ch, 123, y + 2.5, 1, 1, 8, STYLE.tiny.font);
  }
}

/** All five are judged: the records are held up one by one, and the ones that
 * went wrong come apart. */
function countUp(d: Dots, g: RequestState, u: number): void {
  let won = 0;
  let last = 0;
  for (let i = 0; i < g.results.length; i++) {
    const k = u - i * 0.25;
    if (k < 0) break;
    const x = 15 + i * 24.5;
    const y = lerp(40, 9, ease.back(ramp(k, 0, 0.16)));
    if (g.results[i]) {
      won++;
      last = k;
      record(d, x, y, 9, u * 9, 1, 0.42);
      d.glow(x, y, 20, 12 * (1 - ramp(k, 0.1, 0.4)), ADD);
      d.sparks(x, y, k - 0.1, 700 + i * 30, 12, 60, 60, 0.5);
    } else {
      const part = Math.max(0, k - 0.16);
      brokenRecord(d, x, y + part * part * 60, 9, part);
    }
  }
  if (!won) return;
  let hits = 0;
  for (let i = 0; i < g.results.length; i++) if (g.results[i]) hits++;
  // it counts up with them, and the last one brings the total down hard
  const landed = won === hits && last > 0.1;
  const count = won === hits && !landed ? won - 1 : won;
  const shown = fmtScore((g.points * count) / hits);
  if (!landed) {
    if (count) d.printC(shown, 64, 19 - Math.round(3 * (1 - ramp(last, 0, 0.1))), STYLE.points);
  } else {
    d.slam(shown, 64, 19, STYLE.points, last - 0.1);
    d.shake(last - 0.1 - SLAM_S, 3);
  }
}

/** Two halves of a record, `part` seconds after it broke. */
function brokenRecord(d: Dots, cx: number, cy: number, r: number, part: number): void {
  const gap = 1 + part * 14;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(31, cy + r); y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const q = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (q > r) continue;
      const crack = cx + Math.sin(y * 1.7) * 1.5;
      const side = x < crack ? -1 : 1;
      d.plot(x + side * gap * 0.5, y + (side > 0 ? part * 8 : 0), q < r * 0.42 ? 7 : q > r - 1.2 ? 7 : 3);
    }
}

const requestGame: SceneDef = {
  durS: 11,
  enter: "push-left",
  fps: 60, // the player is steering by it
  draw(d, s) {
    const g = s.live as RequestState | undefined;
    if (!g) return;
    let judged = 0;
    while (judged < g.results.length && g.results[judged] !== null) judged++;
    const since = g.t - g.first - (judged - 1) * g.every;
    const open = judged < g.results.length;
    if (!open && since > 0.55) {
      countUp(d, g, since - 0.55);
      return;
    }
    const verdict = judged > 0 && (since < VERDICT_S || !open);
    const right = judged > 0 && g.results[judged - 1] === true;
    const left = g.first + judged * g.every - g.t;
    const span = judged ? g.every - VERDICT_S : g.first;
    const side = g.lever === "left" ? "A" : "B";
    const match = open && g.lever === g.required[judged];
    const closing = open && !verdict && left < 0.5;
    const brief = 1 - ease.inOut(ramp(s.t, BRIEF_S, BRIEF_S + 0.2));
    const beat = Math.floor(left * 14) % 2 === 0;

    // the record: the new side is face up from the first picture of the flip,
    // because that is the side the rules will judge
    const wide = lerp(0.2, 1, ease.out(ramp(g.flipped, 0, 0.14)));
    const jolt = verdict && !right ? Math.sin(since * 90) * 2.5 * Math.max(0, 1 - since / 0.25) : 0;
    const cx = DISC_X + jolt;
    d.glow(cx, 16, 30, match ? 6 : 2);
    if (verdict && right) {
      d.ring(cx, 16, 15 + since * 90, 3, 15 * (1 - since / 0.55), MAX);
      d.ring(cx, 16, 15 + since * 50, 2, 11 * (1 - since / 0.55), MAX);
    }
    record(d, cx, 16, DISC_R, g.t * 5, wide, 0.66);
    letter(d, side, cx, 16, wide, 1, 0);
    if (verdict && !right) for (let i = 0; i < 3; i++) d.line(cx - 12, 24 - i, cx + 12, 9 - i, 15 * (1 - since / 0.5), 15 * (1 - since / 0.5));

    // the time left, as a hoop of light that runs out round the record
    if (open && !verdict) {
      const lit = clamp01(left / span);
      for (let i = 0; i < 90; i++) {
        const u = i / 90;
        if (u > lit) break;
        const a = -Math.PI / 2 - u * TAU;
        d.plot(cx + Math.cos(a) * 16.2, 16 + Math.sin(a) * 15.6, closing ? (beat ? 15 : 8) : 11, MAX);
      }
    }

    // the needle touches at the moment the rules look
    const swing = verdict ? (open ? 1 - ease.inOut(ramp(since, 0.12, VERDICT_S)) : 1) : ease.in(1 - clamp01(left / span)) * 0.65 + 0.35 * (1 - clamp01(left / span));
    const a = lerp(ARM_REST, ARM_DOWN, swing);
    const tx = PIVOT_X + Math.cos(a) * ARM;
    const ty = PIVOT_Y + Math.sin(a) * ARM;
    arm(d, PIVOT_X, PIVOT_Y, tx, ty, closing ? 15 : 12);
    if (verdict) d.sparks(tx, ty, since, 40 + judged * 20, right ? 16 : 10, right ? 70 : 40, 60, 0.45);

    if (verdict) {
      speech(d, jolt * 0.5, right ? 14 : 5);
      const k = ramp(since, 0, 0.1);
      if (right) {
        d.limb(9, 17, 2, lerp(9, 16, k), lerp(17, 24, k), 2, 0);
        if (k > 0.5) d.limb(16, 24, 2, lerp(16, 31, k * 2 - 1), lerp(24, 7, k * 2 - 1), 2, 0);
      } else {
        d.limb(11, 7, 2, lerp(11, 29, k), lerp(7, 24, k), 2, 0);
        d.limb(29, 7, 2, lerp(29, 11, k), lerp(7, 24, k), 2, 0);
      }
    } else if (open) bubble(d, 0, g.required[judged], judged ? since - VERDICT_S : Math.max(0, s.t - BRIEF_S - 0.1), match ? 13 : closing && beat ? 15 : 10);
    runningOrder(d, g, judged);

    if (brief < 1 && s.t < REMIND_S) {
      const y = lerp(33, 27, ramp(s.t, BRIEF_S + 0.05, BRIEF_S + 0.2));
      d.rect(44, y - 1, 73, 6, 0);
      d.printC(s.sub, 80, Math.round(y), STYLE.tiny);
    }
    // what it is and which buttons, gone well before the first needle drops
    if (brief > 0) {
      const y = Math.round(lerp(-12, 0, brief));
      d.rect(0, 0, 50, 32, 0);
      d.rect(97, 0, 31, 32, 0);
      d.rect(0, 0, 128, y + 10, 0);
      // which flipper is which, either side of the record, and it answers
      const wave = Math.floor(s.t * 6) % 2;
      for (let i = 0; i < 6; i++) {
        d.rect(lerp(-20, 12, brief) + i - wave, 16 - i, 1, i * 2 + 1, side === "A" ? 15 : 7);
        d.rect(lerp(148, 120, brief) - i + wave, 16 - i, 1, i * 2 + 1, side === "B" ? 15 : 7);
      }
      letter(d, "A", lerp(-10, 29, brief), 16.5, 1, 0.85, side === "A" ? 15 : 7);
      letter(d, "B", lerp(138, 106, brief), 16.5, 1, 0.85, side === "B" ? 15 : 7);
      d.printC(s.caption, 64, y, lineFor(s.caption));
      d.shine(s.caption, 64, y, lineFor(s.caption), ramp(s.t, 0.4, 0.9));
      d.rect(0, lerp(33, 23, brief), 128, 9, 0);
      d.printC(s.sub, 64, Math.round(lerp(34, 24, brief)), fit(s.sub, 126, SUBS));
    }
  },
};

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: out of the microphone's ribs, back across the roofs, and the
   * station comes on. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const back = ease.inOut(ramp(t, 0.3, 1.15));
      d.stars(t, 5, 34, -2, 0, 9);
      farTown(d, art, t * 3, lerp(34, 21, back));
      const on = t - 1.1;
      const pulse = on > 0 ? 0.75 + 0.25 * Math.sin(t * 7) : 0;
      if (back > 0.5) {
        const lift = lerp(30, 0, ease.out(ramp(t, 0.75, 1.15)));
        signal(d, 99, 4, on, 12, 46, 15, 2.4, 105);
        d.rect(87, 18 + lift, 41, 14, 0);
        d.gradient(88, 19 + lift, 40, 13, 4, 2);
        d.rect(87, 18 + lift, 41, 1, 11);
        d.rect(87, 18 + lift, 1, 14, 8);
        mast(d, 99, 4 + lift, 18 + lift, 5, 13, on < 0 ? 18 - ramp(t, 0.9, 1.1) * 14 : 999);
        beacon(d, 99, 3 + lift, pulse);
      }
      const size = lerp(5, 1, back);
      microphone(d, lerp(70, 16, back), lerp(8, 14, back), size, lerp(-1.2, 1.3, ramp(t, 0.05, 0.9)) + (t > 2.6 ? ramp(t, 2.6, 3.2) * 3 - 3.6 : 0));
      const gap = s.caption.indexOf(" ");
      if (gap > 0 && on > 0) {
        const first = TITLE_LINES[0];
        const second = TITLE_LINES[1];
        d.enter(first, 61, 2, STYLE.title, on, "drop", 0.05);
        d.enter(second, 61, 17, STYLE.title, on - 0.2, "drop", 0.05);
        d.shine(first, 61, 2, STYLE.title, ramp(t, 2.3, 2.8));
        d.shine(second, 61, 17, STYLE.title, ramp(t, 2.45, 2.95));
      }
      d.enter("PINBALL", 108, 20, STYLE.tiny, t - 1.9, "type", 0.03);
      d.enter("REVERIE", 108, 26, STYLE.tiny, t - 2.15, "type", 0.03);
    },
  },

  /** Ten spins of the dial: the needle hunts, and the static clears. */
  tuned: {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const lock = 0.56;
      const u = t - lock;
      const at = u < 0 ? 64 + 60 * Math.cos(t * 11.5 + 2.6) * Math.exp(-t * 2.2) * (1 - ramp(t, 0.45, lock)) : 64;
      const clear = Math.exp(-(((at - 64) / 10) ** 2));
      snow(d, t, 10 * (1 - clear * 0.95), 0.5, 12, 32);
      trace(d, 21.5, 1 + 8 * clear, t, 5 + 9 * clear, 5 * (1 - clear));
      // the lit glass and its numbers
      d.gradient(0, 0, 128, 12, 6, 3);
      for (let i = -2; i < 28; i++) d.rect(9 + i * 4.4, i % 5 ? 10 : 8, 1, i % 5 ? 2 : 4, 12);
      for (let i = 0; i < DIAL.length; i++) d.printC(DIAL[i], 9 + i * 22, 1, DIAL_INK);
      d.glow(at, 12, 20, 6 + 7 * clear);
      d.rect(at - 2, 0, 4, 32, 0);
      d.rect(at - 1, 0, 2, 32, 15);
      if (u < 0) return;
      d.ring(64, 16, u * 170, 5, 14 * (1 - ramp(u, 0, 0.5)), MAX);
      d.flash(14 * (1 - ramp(u, 0, 0.12)));
      awardOver(d, s, u - 0.04);
    },
  },

  /** All three faders down: the desk comes up. */
  faders: {
    durS: 1.4,
    enter: "push-up",
    draw(d, s) {
      const { t } = s;
      for (let i = 0; i < 9; i++) {
        const x = 1 + i * 14;
        const go = t - 0.05 - Math.abs(i - 4) * 0.05;
        const k = go < 0 ? 0 : ease.back(ramp(go, 0, 0.16));
        const y = lerp(25, 3, k);
        // the meter beside it jumps after the knob and falls back
        const level = go < 0 ? 0.12 : 0.55 + 0.4 * Math.abs(Math.sin(t * (7 + (i % 3)) + i * 2));
        for (let r = 0; r < 10; r++) {
          const on = r / 10 < level * (go < 0 ? 1 : ramp(go, 0.02, 0.2));
          d.rect(x + 8, 28 - r * 3, 4, 2, on ? (r > 7 ? 15 : 8 + r * 0.5) : 2);
        }
        d.rect(x + 3, 1, 1, 30, 4);
        d.rect(x, y - 3, 7, 6, 0);
        d.rect(x, y - 2, 7, 5, 9);
        d.rect(x, y - 2, 7, 1, 15);
        d.rect(x, y, 7, 1, 15);
        d.rect(x, y + 2, 7, 1, 5);
        d.glow(x + 3, y, 12, 10 * (1 - ramp(go, 0.1, 0.35)) * (go > 0 ? 1 : 0));
      }
      d.shake(t - 0.2, 2, 0.15);
      awardOver(d, s, t - 0.44);
    },
  },

  /** The clock moves on: the card flips over. `marks` are the hours so far. */
  hour: {
    durS: 1.5,
    enter: "blinds",
    draw(d, s) {
      const { t } = s;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n++;
      const dawn = n >= 5;
      const u = t - 0.34;
      if (dawn) {
        d.rays(28, 34, 16, t * 0.9, 9 * ramp(t, 0.3, 0.7), 6);
        d.rect(56, 24, 72, 8, 6, SUB);
      } else d.stars(t, 31, 26, 0, -5, 8);
      // the card: the old hour folds down to its middle, the new one unfolds
      const fold = t < 0.2 ? 1 : t < 0.34 ? 1 - ramp(t, 0.2, 0.34) : ease.back(ramp(u, 0, 0.2));
      const tall = 15 * Math.max(0.05, fold);
      const hour = u < 0 ? n - 1 : n;
      d.rect(0, 0, 56, 32, 0);
      d.rect(0, 16 - tall, 54, tall, 6);
      d.rect(0, 16, 54, tall, 4);
      d.box(0, 16 - tall, 54, tall * 2, 11);
      if (hour <= 0) {
        letter(d, "1", 17, 16, 1.5, 1.45 * fold, 15, STYLE.score.font);
        letter(d, "2", 36, 16, 1.5, 1.45 * fold, 15, STYLE.score.font);
      } else {
        letter(d, HOURS[Math.min(5, hour)], 13, 16, 1.7, 1.55 * fold, 15, STYLE.score.font);
        letter(d, "A", 31, 16, 1, 1.5 * fold, 13);
        letter(d, "M", 44, 16, 1, 1.5 * fold, 13);
      }
      d.rect(0, 16, 54, 1, 0);
      d.rect(0, 13, 1, 6, 9);
      d.rect(53, 13, 2, 6, 9);
      d.glow(29, 16, 50, 12 * (1 - ramp(u, 0.05, 0.3)) * (u > 0 ? 1 : 0));
      d.shake(u - 0.1, 2, 0.15);
      d.enter("BONUS", 80, 2, STYLE.bold, t - 0.1, "rise", 0.03);
      for (let i = 0; i < 5; i++) {
        const x = 68 + i * 12;
        const on = i < n && !(i === n - 1 && u < 0);
        d.disc(x, 19, 4, 0);
        d.disc(x, 19, 3, on ? 14 : 2);
        d.ring(x, 19, 3.6, 1, on ? 15 : 6);
        if (on && i === n - 1) d.glow(x, 19, 13, 12 * (1 - ramp(u, 0, 0.5)));
      }
      d.enter(s.sub, 92, 25, fit(s.sub, 72, SUBS), t - 0.6, "type", 0.015);
      const times = s.caption.slice(-2);
      d.slam(times, 113, 0, STYLE.title, u - 0.12);
      d.shake(u - 0.12 - SLAM_S, 3);
    },
  },

  /** Skill shot: everyone who is still up opens their eyes. */
  "night-owls": {
    durS: 1.5,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const words = ramp(t, 0.3, 0.42);
      for (let i = 0; i < OWLS.length; i += 3) {
        const r = OWLS[i + 2];
        const wake = ramp(t, 0.02 + i * 0.008, 0.09 + i * 0.008) * (Math.floor(t * 9 + i * 1.3) % 7 ? 1 : 0);
        const v = 15 - 10.5 * words;
        for (let e = 0; e < 2; e++) {
          const x = OWLS[i] + e * (r * 2 + 2);
          if (wake > 0.5) {
            d.disc(x, OWLS[i + 1], r, v);
            d.disc(x + 0.5, OWLS[i + 1], r * 0.36, 0);
          } else if (t > 0.02 + i * 0.008) d.rect(x - r, OWLS[i + 1], r * 2, 1, v * 0.7);
        }
      }
      const up = ease.back(ramp(t, 0.1, 0.34));
      const y = lerp(34, 0, up) - Math.abs(Math.sin(t * 9)) * 1.4 * (t > 0.4 ? 1 : 0);
      const owl = art("owl");
      d.rect(0, 0, 37, 32, 0);
      d.glow(18, 16, 30, 5 * up);
      d.carve(owl, 1, y);
      d.sprite(owl, 1, y);
      const open = t < 0.36 ? ramp(t, 0.24, 0.36) : Math.abs(t - 0.98) < 0.05 ? 0.15 : 1;
      const look = t > 0.7 ? 1.3 * Math.sin((t - 0.7) * 7) : 0;
      for (let e = 0; e < 2; e++) {
        const ex = 12.2 + e * 11.6;
        d.disc(ex, y + 11, 6.4, 2);
        d.disc(ex, y + 11, 5.4, 15);
        if (open < 1) {
          d.disc(ex, y + 11, 5.4, 7);
          d.rect(ex - 5, y + 11 - 2 * open, 10, 1 + 4 * open, 15);
        }
        d.disc(ex + look, y + 11, 2.5 * Math.max(0.3, open), 0);
        d.plot(ex + look - 1, y + 10, 15);
      }
      d.glow(18, 11, 40, 13 * (1 - ramp(t, 0.36, 0.6)) * (t > 0.3 ? 1 : 0));
      award(d, s, t - 0.34, 83, 88);
    },
  },

  /** An aerial run that was not tuned: up the run, off the end, and the top of
   * the mast spits at the ball as it goes over. */
  aerial: {
    durS: 1.4,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const leap = 0.3;
      const u = t - leap;
      const off = ramp(u, 0, 0.5);
      const climb = ease.out(ramp(t, 0, leap));
      const up = ease.out(ramp(u, -0.08, 0.16));
      d.stars(t, 61, 24, -24, 30 - 18 * off, 8);
      farTown(d, art, t * 40, 21 + off * 3, 3);
      const x = lerp(-8, 25, climb) + 9 * ease.out(ramp(u, 0, 0.3)) + Math.sin(t * 5) * off;
      const y = lerp(36, 15, climb) - 7 * ease.back(ramp(u, 0, 0.24)) + Math.sin(t * 8) * 1.4 * off;
      // the glass run and its ribs rush down past the ball, then run out
      const end = u > 0 ? 40 - u * 260 : 130;
      for (let i = -2; i < 12; i++) {
        const k = i * 11 - ((t * 120) % 11);
        if (k > end) break;
        d.line(-12 + k, 32 - k * 0.72, k, 48 - k * 0.72, 5, 9);
      }
      if (end > -20) {
        const ex = -20 + end;
        const ey = 50 - end * 0.72;
        d.limb(-20, 41, 1, ex, ey - 9, 1, 14);
        d.limb(-12, 57, 1.4, ex + 8, ey + 7, 1.4, 11);
      }
      if (up > 0) {
        const tip = lerp(46, 7, up);
        const spit = 0.55 + 0.45 * Math.sin(t * 47);
        d.glow(13, tip, 22, 9 * spit * off + 2);
        mast(d, 13, tip, tip + 30, 11, 13);
        d.disc(13, tip, 2, 15);
        if (u > 0.06) {
          bolt(d, 14, tip, x - 5, y + 1, t, 3, 15);
          // stray ones go to the sky and the roofs
          bolt(d, 13, tip, 13 - 10 * spit, tip - 6, t, 31, 11);
          bolt(d, 13, tip, 26 + 6 * spit, tip + 19, t, 77, 9);
        }
      }
      for (let i = -1; i <= 1; i++) {
        // the wind off it on the way up
        const len = 20 + 9 * Math.sin(t * 31 + i * 2);
        d.line(x - len + i * 3, y + len * 0.72 + i * 4, x - 6 + i * 3, y + 5 + i * 4, 0, (9 - 3 * Math.abs(i)) * (1 - 0.6 * up), MAX);
      }
      d.disc(x, y, 7, 0);
      steelBall(d, x, y, 6.2);
      d.glow(x, y, 30, 12 * (1 - ramp(u, 0, 0.25)) * (u > 0 ? 1 : 0));
      if (u > 0) d.rect(42, 0, 86, 32, 3, SUB);
      award(d, s, u - 0.04, 86, 82);
    },
  },

  /** A tuned run: the current climbs the mast and the signal goes out. */
  "signal-boost": {
    durS: 1.7,
    enter: "push-up",
    exit: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.42;
      const u = t - hit;
      d.stars(t, 71, 30, 0, 0, 8);
      // the town lights up as the first ring goes over it
      street(d, art, 20, 11, 0.25 + (u > 0 ? 0.75 * ramp(u, 0, 0.4) : 0), -1);
      d.rect(50, 8, 28, 24, 0);
      d.rect(48, 28, 32, 4, 4);
      d.rect(48, 28, 32, 1, 11);
      if (u > 0) {
        d.glow(64, 5, 100, 10 * (1 - ramp(u, 0, 0.7)));
        signal(d, 64, 5, u, 15, 95, 15, 3.5, 150);
      }
      mast(d, 64, 5, 28, 8, 12, u < 0 ? lerp(38, 4, ease.in(ramp(t, 0, hit))) : 999);
      const climb = lerp(36, 5, ease.in(ramp(t, 0, hit)));
      if (u < 0) {
        d.glow(64, climb, 22, 12);
        d.sparks(64, climb, (t * 8) % 1 * 0.3, Math.floor(t * 8) * 40, 9, 60, 60, 0.3);
      }
      beacon(d, 64, 4, u > 0 ? 1 : 0.2, u > 0 ? 1.2 + 2 * Math.exp(-u * 7) : 1);
      d.flash(15 * (1 - ramp(u, 0, 0.14)) * (u > 0 ? 1 : 0));
      d.shake(u, 4, 0.3);
      awardOver(d, s, u - 0.26);
    },
  },

  /** A full orbit: the signal sweeps the city and the city looks up, and keeps
   * looking up as the next ones go over. */
  sweep: {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const first = t < 0.58;
      const k = first ? ramp(t, 0.02, 0.58) : ((t - 0.58) / 0.5) % 1;
      const edge = lerp(-20, 160, k);
      d.stars(t, 81, 26, -6, 0, 8);
      farTown(d, art, t * 10, 9);
      street(d, art, 6 + t * 26, 5, 1, 0, 14, edge, first ? 0.12 : 0.5, 7);
      // the front of the wave, leaning into it
      for (let i = 0; i < 4; i++) d.line(edge - i * 7 - 6, 32, edge - i * 7 + 5, 0, (15 - i * 4) * 0.6, 15 - i * 4);
      d.glow(edge, 10, 32, 10 * (1 - ramp(k, 0.85, 1)));
      if (first) {
        const by = 5 - 3 * Math.sin(k * Math.PI);
        d.limb(edge - 40, by + 3, 0, edge, by, 3.5, 9, MAX);
        steelBall(d, edge + 2, by, 4.5);
      }
      awardOver(d, s, t - 0.42, 0.22);
    },
  },

  /** The phone: an ordinary request. */
  request: {
    durS: 1.6,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const ringing = t < 0.62 || (t > 0.95 && t < 1.35);
      const shake = ringing ? Math.sin(t * 95) : 0;
      const up = ringing ? 2.4 + Math.abs(Math.sin(t * 60)) * 2 : 0.4;
      d.glow(26, 17, 46, ringing ? 7 + 3 * shake : 4);
      if (ringing)
        for (let i = 0; i < 2; i++) {
          const r = 25 + i * 7 + ((t * 40) % 7);
          for (let a = -0.75; a <= 0.75; a += 0.045) {
            d.plot(26 + Math.cos(a) * r, 12 + Math.sin(a) * r * 0.8, 12 - i * 5, MAX);
            d.plot(26 - Math.cos(a) * r, 12 + Math.sin(a) * r * 0.8, 12 - i * 5, MAX);
          }
        }
      telephone(d, art, 2 + shake * 1.2, 5, up, shake * 1.5, t);
      award(d, s, t - 0.34, 90, 74);
    },
  },

  /** The phone: a shout-out, through the tannoy. */
  shoutout: {
    durS: 1.6,
    enter: "wipe",
    draw(d, s) {
      const { t, art } = s;
      const shout = 0.2;
      const u = t - shout;
      const horn = art("horn");
      const puff = u < 0 ? 1 - 0.16 * ease.in(ramp(t, 0, shout)) : 1 + 0.18 * Math.exp(-u * 7) * Math.cos(u * 36);
      if (u > 0)
        for (let i = 0; i < 7; i++) {
          // waves of it, out of the mouth and away
          const r = 14 + ((u * 120 + i * 17) % 119);
          if (r > 14 + u * 120) continue;
          const v = (12 - 7 * ramp(u, 0.1, 0.3)) * (1 - r / 140);
          for (let a = -0.5; a <= 0.5; a += 0.6 / r) {
            d.plot(24 + Math.cos(a) * r, 16 + Math.sin(a) * r, v, MAX);
            d.plot(23 + Math.cos(a) * r, 16 + Math.sin(a) * r, v * 0.7, MAX);
          }
        }
      d.stamp(horn, 22 - (puff - 1) * 30, 16, puff);
      d.glow(38, 16, 26, 13 * (1 - ramp(u, 0, 0.3)) * (u > 0 ? 1 : 0));
      d.shake(u, 3, 0.3);
      if (u < 0) return;
      if (u < 0.2) {
        const k = u / 0.2;
        d.printZoom(s.caption, lerp(48, 87, k), 16, STYLE.title, lerp(0.15, 1, k), 15);
        return;
      }
      award(d, s, u - 0.07, 87, 80);
    },
  },

  /** The phone: a dedication, by post. */
  dedication: {
    durS: 1.75,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const open = 0.24;
      const u = t - open;
      const w = u - 0.36;
      const beat = Math.max(0, Math.sin(t * 11)) ** 3;
      // it swells out of the envelope, then stands aside for the words
      const x = lerp(64, 17, ease.inOut(ramp(w, -0.12, 0.06)));
      if (u < 0.34) {
        const fall = u > 0.1 ? (u - 0.1) ** 2 * 420 : 0;
        const env = art("envelope");
        d.glow(64, 16, 60, 5);
        const y = lerp(-34, 0, ease.bounce(ramp(t, 0, 0.18))) + fall;
        d.sprite(env, 42, y, u < 0 ? 0 : 1);
        if (u > 0) d.glow(64, 12, 46, 13 * (1 - ramp(u, 0, 0.3)));
      }
      if (u > 0) {
        const size = lerp(3, 14, ease.back(ramp(u, 0, 0.26))) + 2.2 * beat;
        for (let i = 0; i < 9; i++) {
          // small ones float up all over the panel
          const k = u * 0.8 + rnd(i) - 0.6;
          if (k < 0) continue;
          const life = k - Math.floor(k);
          heart(d, 64 + (i - 4) * 14 + Math.sin(t * 5 + i) * 3, 36 - life * 44, 2.6 + rnd(i + 20) * 1.6, 12 * (1 - life), 0);
        }
        makeRoom(d, w, 80, 46);
        d.glow(x, 15, size * 2.4, 6 + 4 * beat);
        d.ring(x, 15, 12 + u * 130, 3, 12 * (1 - ramp(u, 0, 0.45)), MAX);
        heart(d, x, 16, size + 1.5, 0, 0, true);
        heart(d, x, 16, size, 15, 1);
      }
      award(d, s, w, 81, 92);
    },
  },

  /** The phone's top prize: the record turns over, and nobody knows it. */
  bside: {
    durS: 1.9,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t } = s;
      const over = 0.6;
      const u = t - over;
      const spin = t * 7;
      if (u < 0) {
        // one and a half turns about its upright edge, faster and faster
        const k = ramp(t, 0.1, over);
        const turn = Math.cos(k * k * Math.PI * 3);
        const r = lerp(15, 27, ease.in(k));
        d.streaks(t, 17, 16, 0, 160 * k, 18, 9 * k);
        record(d, 64, 16, r, spin, turn, 0.44);
        letter(d, turn > 0 ? "A" : "?", 64, 16, Math.abs(turn) * (r / 15) * 0.85, (r / 15) * 0.75, 0);
        return;
      }
      // it fills the panel, then rolls aside for the words
      const w = u - 0.34;
      const roll = ease.inOut(ramp(w, -0.12, 0.06));
      const x = lerp(64, 17, roll);
      const r = lerp(27 + 6 * Math.exp(-u * 9), 15.5, roll);
      d.rays(x, 16, 16, t * 1.8, 11 - 5 * ramp(u, 0.2, 0.4), 10);
      record(d, x, 16, r, spin, 1, 0.5);
      letter(d, "?", x, 16, lerp(1.6, 1, roll), lerp(1.5, 0.95, roll), 0);
      for (let i = 0; i < 4; i++) d.sparks(118, i % 2 ? 26 : 5, u - 0.45 - i * 0.16, 400 + i * 50, 18, 60, 40, 0.7);
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      d.shake(u, 4, 0.28);
      award(d, s, w, 81, 92);
    },
  },

  /** REQUEST SHOW is waiting: a dial as big as the panel runs back round, and
   * someone starts on the next number. */
  "request-lit": {
    durS: 1.3,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const wind = ease.inOut(ramp(t, 0.66, 0.9)) * (1 - ease.inOut(ramp(t, 0.94, 1.3)));
      const turn = 2.9 * (1 - ease.out(ramp(t, 0, 0.5))) + 0.1 * Math.sin(t * 40) * Math.exp(-Math.max(0, t - 0.4) * 14) * ramp(t, 0.4, 0.44) + 1.5 * wind;
      dial(d, 20, 15.5, 21, turn, t);
      award(d, s, t - 0.1, 86, 82);
    },
  },

  /** The video mode itself. */
  "request-game": requestGame,

  /** How it went, and what the cat thought. `marks` are the five requests. */
  played: {
    durS: 1.9,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n++;
      const all = n > 0 && n === s.marks.length;
      const cat = art("cat");
      if (all) d.rays(15, 14, 14, t * 2, 6, 12);
      moon(d, 15, 13, 16, n ? 13 : 6);
      const hop = all ? Math.abs(Math.sin(t * 9)) * 5 : n ? Math.max(0, Math.sin(t * 12)) * 1.4 : 0;
      const lean = n ? 0 : Math.sin(t * 3) * 0.6;
      const pose = n ? Math.floor(t * 4) % 2 : Math.abs(t - 1.1) < 0.2 ? 0 : 2; // one look, and back to sleep
      // the turntable it sits on
      d.rect(0, 27, 31, 5, 0);
      d.limb(3, 29, 1.5, 27, 29, 1.5, 9);
      d.line(3, 28, 27, 28, 15);
      const spot = 15 + Math.cos(t * 9) * 11;
      d.line(spot - 2, 29, spot + 2, 29, n ? 15 : 12);
      d.carve(cat, 3 + lean, 2 - hop, pose);
      d.sprite(cat, 3 + lean, 2 - hop, pose);
      if (n) notes(d, 27, 26, t, all ? 4 : 2, 13, 12);
      if (all) for (let i = 0; i < 3; i++) d.sparks(50 + i * 34, 10, t - 0.5 - i * 0.16, 500 + i * 40, 20, 90, 60, 0.8);
      const turn = t - 1.15;
      if (all && s.sub && turn > 0) {
        const line = titleFor(s.sub, 96);
        d.slam(s.sub, 79, Math.floor((32 - line.font.h) / 2), line, turn);
        d.shake(turn - SLAM_S);
      } else prize(d, s.caption, s.points, t - 0.2, 79, 96);
    },
  },

  /** A caller goes on hold: the cord is plugged in. `marks` are the lines. */
  caller: {
    durS: 1.45,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const home = 0.3;
      const u = t - home;
      let n = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) n++;
      const plug = art("plug");
      // drawn back, then driven in up to the collar
      const x = u < 0 ? lerp(-34, -16, ease.out(ramp(t, 0, 0.12))) - 12 * ease.inOut(ramp(t, 0.1, 0.2)) + 46 * ease.in(ramp(t, 0.2, home)) : 18 - 2 * Math.exp(-u * 12) * Math.sin(u * 70);
      const y = 9;
      d.glow(50, 15, 40, 4);
      // the cord hangs off the end of it and whips
      let lx = x + 2;
      let ly = y + 7.5;
      for (let i = 1; i < 12; i++) {
        const nx = x + 2 - i * 4;
        const ny = y + 7.5 + i * i * 0.12 + Math.sin(i * 0.9 - t * 16) * i * 0.32 * (u < 0 ? 1 : Math.exp(-u * 4));
        d.limb(nx, ny, 1.6, lx, ly, 1.6, 7);
        d.line(nx, ny - 1, lx, ly - 1, 12);
        lx = nx;
        ly = ny;
      }
      d.sprite(plug, x, y);
      // the board stands in front of the tip
      d.rect(54, 0, 22, 32, 0);
      d.gradient(55, 0, 20, 32, 7, 3);
      d.rect(55, 0, 1, 32, 12);
      for (let i = 0; i < 5; i++) d.rect(56, 3 + i * 7, 18, 1, 2);
      d.rect(52, 9, 4, 14, 0);
      d.gradient(52, 10, 3, 12, 15, 6);
      for (let i = 0; i < 3; i++) {
        const on = i < n && !(i === n - 1 && u < 0.06);
        const ly2 = 5.5 + i * 10.5;
        d.disc(65, ly2, 5, 0);
        d.ring(65, ly2, 4.4, 1, on ? 15 : 9);
        d.disc(65, ly2, 3, on ? (i === n - 1 ? 15 : 12) : 2);
        if (on && i === n - 1) d.glow(65, ly2, 24, 13 * (1 - ramp(u, 0.1, 0.8)) + 3 + 2 * Math.sin(t * 16));
      }
      if (u > 0) {
        d.glow(52, 16, 36, 15 * (1 - ramp(u, 0, 0.22)));
        d.sparks(51, 16, u, 320, 24, 90, 60, 0.6);
      }
      d.shake(u, 4, 0.25);
      const gap = s.caption.lastIndexOf(" ");
      if (gap < 0) return;
      d.slam("CALLER", 103, 1, lineFor("CALLER", 48), u - 0.12);
      d.slam(s.caption.slice(gap + 1), 103, 11, STYLE.title, u - 0.24);
      if (u > 0.3) d.printC(s.sub, 103, 25, fit(s.sub, 50, SUBS));
      d.shake(u - 0.24 - SLAM_S, 2);
    },
  },

  /** Three callers: the sign stutters, catches and blazes. */
  "on-air": {
    durS: 2.4,
    enter: "iris-close",
    exit: "flash",
    draw(d, s) {
      // straight after whatever filled the last line, it is already catching
      const t = s.t + (s.dur < 2 ? 0.44 : 0);
      const hit = 0.62;
      const u = t - hit;
      if (u < 0) {
        const on = (t > 0.16 && t < 0.2) || (t > 0.32 && t < 0.4) ? 0.75 : t > 0.5 && t < 0.54 ? 0.4 : 0;
        onAirSign(d, 64, 16, 2, on);
        d.glow(64, 30, 50, on ? 5 : 0);
        if (on) d.sparks(28, 30, t % 0.16, Math.floor(t * 6) * 20, 8, 50, 90, 0.2);
        return;
      }
      const up = ease.inOut(ramp(u, 0.5, 0.64));
      if (up > 0) {
        d.rays(64, 9, 16, t * 1.6, 9 * up, 14);
        d.marquee(t, 13 * up);
      }
      const size = lerp(2 + 0.5 * Math.exp(-u * 12), 1, up);
      onAirSign(d, 64, lerp(16, 9.5, up), size, 1 - 0.1 * Math.max(0, Math.sin(u * 44)) * (up < 1 ? 1 : 0));
      if (up < 1) d.glow(64, 16, 92, 15 * (1 - ramp(u, 0, 0.45)));
      for (let i = 0; i < 4; i++) d.sparks(i % 2 ? 122 : 6, 16, u - i * 0.1, 100 + i * 40, 20, 90, 70, 0.7);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.shake(u, 5, 0.3);
      if (s.sub) {
        const line = lineFor(s.sub, 122);
        d.slam(s.sub, 64, 20, line, u - 0.64);
        d.shine(s.sub, 64, 20, line, ramp(u, 0.9, 1.3));
        d.shake(u - 0.64 - SLAM_S, 3);
      }
    },
  },

  /** Jackpot on the aerial: straight up the inside of the mast. */
  "aerial-jackpot": {
    durS: 1.85,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const top = 0.62;
      const u = t - top;
      if (u < 0) {
        const go = t * 3 + t * t * 9;
        const size = lerp(1, 10, ease.in(ramp(t, 0, top)));
        d.glow(64, 16, size * 5, 14);
        for (let i = 0; i < 9; i++) {
          // bays of lattice, each a square ring further up
          const z = i - (go - Math.floor(go)) + 0.25;
          if (z <= 0.1) continue;
          const near = 13 / z;
          const far = 13 / (z + 1);
          const v = Math.min(15, 15 / (0.6 + z * 0.55));
          d.box(64 - near * 2.2, 16 - near, near * 4.4, near * 2, v, MAX);
          const flip = (Math.floor(go) + i) % 2 ? 1 : -1;
          d.line(64 - near * 2.2 * flip, 16 - near, 64 + far * 2.2 * flip, 16 - far, v * 0.8);
          d.line(64 + near * 2.2 * flip, 16 + near, 64 - far * 2.2 * flip, 16 + far, v * 0.8);
          d.line(64 - near * 2.2, 16 + near * flip, 64 - far * 2.2, 16 - far * flip, v * 0.7);
          d.line(64 + near * 2.2, 16 - near * flip, 64 + far * 2.2, 16 + far * flip, v * 0.7);
        }
        for (let k = -1; k <= 1; k += 2) {
          d.line(64 + k * 4, 14, 64 + k * 70, -16, 4, 15);
          d.line(64 + k * 4, 18, 64 + k * 70, 48, 4, 13);
        }
        d.disc(64, 16, size, 15);
        d.shake(t, 2.5, 1.2);
        return;
      }
      d.rays(64, 16, 14, t * 2.2, 12 - 5 * ramp(u, 0.1, 0.4), 4);
      signal(d, 64, 16, u, 12 - 5 * ramp(u, 0.1, 0.4), 110, 26, 4, 100);
      for (let i = 0; i < 4; i++) d.sparks(i % 2 ? 108 : 20, 18, u - 0.5 - i * 0.16, 900 + i * 60, 20, 90, 50, 0.8);
      d.flash(15 * (1 - ramp(u, 0, 0.18)));
      d.marquee(t, 14);
      award(d, s, u - 0.1, 64, 122);
      d.shake(u, 5, 0.3);
    },
  },

  /** Jackpot on the sweep: round the painted arch, lighting every band. */
  "sweep-jackpot": {
    durS: 1.8,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const k = ramp(t, 0.02, 0.56);
      const a = Math.PI * (1.06 - 1.12 * k);
      const u = t - 0.56;
      d.stars(t, 91, 20, 0, 0, 8);
      const run = Math.floor(t * 16);
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 128; x++) {
          // flattened, so the arch spans the whole panel
          const dx = (x - 64) * 0.62;
          const dy = 45 - y;
          const q = Math.sqrt(dx * dx + dy * dy);
          const band = Math.floor((45 - q) / 5.2);
          if (band < 0 || band > 4) continue;
          const gone = Math.atan2(dy, dx) > a;
          const edge = (45 - q) / 5.2 - band;
          const v = gone ? ARCH[(band + (u > 0 ? run : 0)) % 5] : 3;
          d.plot(x, y, edge < 0.2 ? v * 0.4 : v);
        }
      const bx = 64 + (Math.cos(a) * 42) / 0.62;
      const by = 45 - Math.sin(a) * 42;
      if (u < 0) {
        d.glow(bx, by, 26, 12);
        d.disc(bx, by, 5.4, 0);
        steelBall(d, bx, by, 4.6);
        d.sparks(bx, by, (t * 9) % 1 * 0.22, Math.floor(t * 9) * 30, 9, 60, 40, 0.25);
        return;
      }
      d.glow(128, 20, 110, 15 * (1 - ramp(u, 0, 0.3)));
      for (let i = 0; i < 5; i++) d.sparks(i % 2 ? 14 : 114, 14, u - i * 0.17, 800 + i * 60, 24, 100, 60, 0.9);
      d.shake(u, 4, 0.25);
      awardOver(d, s, u - 0.04);
    },
  },

  /** Jackpot at the switchboard: every line in the city lights. */
  "caller-jackpot": {
    durS: 1.8,
    enter: "blinds",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.5;
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 16; c++) {
          const x = 4 + c * 8;
          const y = 4 + r * 8;
          const q = Math.sqrt((x - 64) ** 2 + ((y - 16) * 1.6) ** 2);
          const reach = t * 190;
          const on = q < reach ? 0.5 + 0.5 * Math.cos(q * 0.16 - t * 17) : 0;
          d.ring(x, y, 3.3, 1, 5 + 5 * on);
          d.disc(x, y, 2, 1 + 14 * on);
        }
      // handsets jump off their hooks
      const hand = art("handset");
      const y = 13 - Math.abs(Math.sin(t * 11)) * 7;
      if (u < 0.12) {
        const drop = Math.max(0, u) * 200;
        d.stamp(hand, 32, y + 6 + drop, 1, -0.3 + 0.16 * Math.sin(t * 50));
        d.stamp(hand, 96, y + 6 + drop, 1, 0.3 + 0.16 * Math.sin(t * 50 + 2));
      }
      d.shake(t - 0.05, 2, 0.5);
      if (u > 0) for (let i = 0; i < 4; i++) d.sparks(i % 2 ? 14 : 114, 16, u - 0.4 - i * 0.17, 860 + i * 60, 20, 90, 50, 0.8);
      awardOver(d, s, u);
    },
  },

  /** The other jackpot shot in time: one record runs into the next. */
  segue: {
    durS: 1.75,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const meet = 0.62;
      const u = t - meet;
      if (u < 0) {
        const mix = ease.inOut(ramp(t, 0.08, 0.46));
        const rush = ease.in(ramp(t, 0.42, meet));
        const lx = lerp(20, 64, rush);
        const rx = lerp(107, 64, rush);
        d.glow(lx, 16, 34, 9 * (1 - mix) + 2);
        d.glow(rx, 16, 34, 9 * mix + 2);
        record(d, lx, 16, 15.5, t * 9, 1, 0.38, 1 - 0.5 * mix);
        record(d, rx, 16, 15.5, t * 9, 1, 0.38, 0.5 + 0.5 * mix);
        // the crossfader between them
        if (rush < 0.5) {
          d.rect(42, 15, 44, 2, 5);
          for (let i = 0; i < 9; i++) d.rect(44 + i * 5, 11, 1, 3, i * 5 < mix * 44 ? 12 : 4);
          const x = lerp(44, 82, mix);
          d.rect(x - 4, 9, 9, 14, 0);
          d.gradient(x - 3, 10, 7, 12, 14, 7);
          d.rect(x, 10, 1, 12, 15);
        }
        return;
      }
      d.rays(64, 16, 16, -t * 2, 11 - 5 * ramp(u, 0.15, 0.4), 8);
      d.ring(64, 16, 15 + u * 150, 5, 15 * (1 - ramp(u, 0, 0.45)), MAX);
      record(d, 64, 16, 15.5 + 15 * ease.out(ramp(u, 0, 0.3)), t * 9, 1, 0.38, 1 - 0.45 * ramp(u, 0.1, 0.2));
      for (let i = 0; i < 4; i++) d.sparks(i % 2 ? 112 : 16, 16, u - 0.4 - i * 0.15, 950 + i * 60, 20, 90, 50, 0.8);
      d.flash(15 * (1 - ramp(u, 0, 0.15)));
      d.shake(u, 4, 0.28);
      awardOver(d, s, u - 0.1);
    },
  },

  /** ON AIR is over: the sign dies, the tape runs off, and the total. A short
   * run is the total alone. */
  "show-over": {
    durS: 2.6,
    enter: "iris",
    draw(d, s) {
      const t = s.t + Math.max(0, 2.6 - s.dur);
      if (t < 0.95) {
        const on = t < 0.34 ? 1 : t < 0.4 ? 0.2 : t < 0.5 ? 0.7 : t < 0.54 ? 0.1 : t < 0.6 ? 0.4 : 0;
        onAirSign(d, 64, 9, 1, on);
        if (t > 0.58) d.sparks(84, 14, t - 0.58, 44, 9, 30, 90, 0.5);
        for (let i = 0; i < 4; i++) d.glow(96 + i * 3, 10 - i * 5 - (t - 0.6) * 9, 7, t > 0.7 ? 3 : 0);
        const line = lineFor(s.caption);
        d.slam(s.caption, 64, 20, line, t - 0.08);
        d.shake(t - 0.08 - SLAM_S);
        return;
      }
      const u = t - 0.95;
      const turn = 9 * (1 - Math.exp(-u * 1.5));
      reel(d, 9, 16, 14, turn);
      reel(d, 118, 16, 14, turn + 1);
      d.line(12, 30, 115, 30, 8);
      const line = lineFor(s.sub, 76);
      d.enter(s.sub, 64, 2, line, u, "type", 0.02);
      const size = numberFor(s.points, 70);
      const y = 13 + Math.floor((15 - size.font.h) / 2);
      d.glow(64, 20, 50, 12 * (1 - ramp(u, 0.45, 0.8)) * (u > 0.45 ? 1 : 0));
      d.slam(s.points, 64, y, size, u - 0.34);
      d.shine(s.points, 64, y, size, ramp(u, 0.8, 1.3));
      d.shake(u - 0.34 - SLAM_S, 4);
    },
  },

  /** Everything is ready: the sky pales and the phone is ringing. */
  "chorus-ready": {
    durS: 1.9,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const up = ease.inOut(ramp(t, 0, 0.5));
      const u = t - 0.52;
      const aside = ease.inOut(ramp(u, -0.08, 0.1));
      d.gradient(0, 0, 128, 32, 1 + 2 * up, 4 + 9 * up);
      d.stars(t, 5, 20, 0, 0, 12 * (1 - up));
      d.glow(lerp(64, 25, aside), 34, 60, 9 * up);
      street(d, art, 24, 18, 0.3, -5, 14);
      makeRoom(d, u, 91, 39, 0.2);
      const ringing = (t * 1.6) % 1 < 0.7;
      const shake = ringing ? Math.sin(t * 95) : 0;
      const x = lerp(40, 1, aside) + shake;
      const y = lerp(38, 5, ease.back(ramp(t, 0.06, 0.28)));
      if (ringing)
        for (let i = 0; i < 2; i++) d.ring(x + 24, 14, 30 + i * 10 + ((t * 50) % 10), 2, (15 - i * 5) * (1 - 0.6 * aside), MAX);
      d.carve(art("phone"), x, y, 0, 1);
      telephone(d, art, x, y, ringing ? 3.4 : 0.4, shake * 1.5, t);
      // the news, then it makes way for what to do about it
      const w = u - 0.34;
      if (w < 0) {
        d.slam(s.caption, 90, 11, lineFor(s.caption, 76), u);
        d.shake(u - SLAM_S);
        return;
      }
      const gap = s.sub.indexOf(" ");
      d.printC(s.caption, 90, 1, fit(s.caption, 76, SUBS));
      d.slam(s.sub.slice(0, gap), 90, 10, STYLE.bold, w);
      d.slam(s.sub.slice(gap + 1), 90, 21, STYLE.bold, w - 0.1);
      d.shine(s.sub.slice(0, gap), 90, 10, STYLE.bold, ramp(w, 0.4, 0.7));
      d.shine(s.sub.slice(gap + 1), 90, 21, STYLE.bold, ramp(w, 0.45, 0.8));
      d.shake(w - 0.1 - SLAM_S, 3);
    },
  },

  /** The wizard mode: the sun comes up over the roofs and the birds go up
   * with it. */
  chorus: {
    durS: 2.4,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.85;
      const u = t - hit;
      const tip = ease.inOut(ramp(u, 0, 0.4));
      const rise = ease.out(ramp(t, 0.1, hit)) * (1 - tip);
      const cy = (u < 0 ? lerp(44, 20, rise) : 20) + 12 * tip;
      d.gradient(0, 0, 128, 32, 1 + 3 * rise, 3 + 4 * rise);
      if (u > 0) signal(d, 64, cy, u, 10, 60, 22, 3, 90);
      sunrise(d, 64, cy, 1 + 0.15 * tip, t, 15 - 6 * tip, 7.5);
      if (u > 0) d.disc(64, cy, 9 + 0.8 * Math.sin(t * 9), 15);
      street(d, art, 116, 17 + 9 * tip, 0.2 + 0.8 * ramp(t, 0.4, 1.3), -7, 15);
      // six of them along the wire, then off
      const sag = 2;
      if (u < 0) {
        d.line(0, 15, 64, 15 + sag, 0, 0, 0);
        d.line(64, 15 + sag, 128, 15, 0, 0, 0);
        const bird = art("songbird");
        for (let i = 0; i < 6; i++) {
          const x = 4 + i * 20 + (i > 2 ? 8 : 0);
          const sing = Math.floor(t * 9 + i * 1.7) % 3 === 0 ? 1 : 0;
          const y = 4 + (i > 0 && i < 5 ? 1 : 0) - sing;
          d.carve(bird, x, y, sing, 1, 0, i > 2);
          d.sprite(bird, x, y, sing, 0, 0, i > 2);
        }
      } else if (u < 0.5) {
        const bird = art("bird");
        for (let i = 0; i < 6; i++) {
          const side = i > 2 ? -1 : 1;
          const x = 4 + i * 20 + (i > 2 ? 8 : 0) + side * -u * (60 + i * 14);
          const y = 4 - u * (50 + 20 * rnd(i));
          d.carve(bird, x, y, t * 18 + i, 1, 0, side > 0);
          d.sprite(bird, x, y, t * 18 + i, 0, 0, side > 0);
        }
      }
      d.flash(13 * (1 - ramp(u, 0, 0.16)) * (u > 0 ? 1 : 0));
      const w = u - 0.2;
      if (w < 0) return;
      const title = titleFor(s.caption);
      const y = s.sub ? 1 : 6;
      d.slam(s.caption, 64, y, title, w);
      d.shine(s.caption, 64, y, title, ramp(w, 0.5, 1));
      d.shake(w - SLAM_S, 4, 0.3);
      if (s.sub) d.slam(s.sub, 64, 16, lineFor(s.sub), w - 0.34);
    },
  },

  /** The wizard mode is over: a wireless on every sill, and the total. */
  "chorus-over": {
    durS: 2.6,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      if (t < 1.1) {
        const beat = Math.abs(Math.sin(t * 10));
        d.gradient(0, 0, 128, 32, 3, 7);
        d.rays(20, 12, 14, t * 0.6, 7, 10);
        const set = art("wireless");
        const y = 2 - beat * 2.5;
        d.carve(set, 1, y);
        d.sprite(set, 1, y);
        for (let r = 0; r < 3; r++) d.ring(14, y + 13, 2 + r * 2.5 + beat, 1, r % 2 ? 3 : 12 - 3 * beat);
        d.rect(0, 28, 128, 4, 0);
        d.rect(0, 28, 128, 1, 14);
        d.rect(0, 29, 128, 3, 6);
        notes(d, 42, 24, t + 1, 4, 15, 34);
        d.rect(42, 0, 86, 28, 4, SUB);
        d.slam(s.caption, 85, 4, titleFor(s.caption, 84), t - 0.15);
        d.enter("WITH THE RADIO ON", 85, 18, STYLE.tiny, t - 0.38, "type", 0.02);
        d.shake(t - 0.15 - SLAM_S);
        return;
      }
      const u = t - 1.1;
      sunrise(d, 64, 26, 1.2, t, 8);
      const bird = art("bird");
      for (let i = 0; i < 7; i++) {
        const x = -24 + u * (70 + 20 * rnd(i)) - i * 12 + 30;
        d.sprite(bird, x, 2 + rnd(i + 8) * 22 + Math.sin(u * 6 + i) * 2, t * 12 + i, 0, -6);
      }
      const line = lineFor(s.sub);
      d.enter(s.sub, 64, 2, line, u, "fly", 0.01);
      const size = numberFor(s.points);
      const y = 13 + Math.floor((16 - size.font.h) / 2);
      d.sparks(64, 20, u - 0.48, 90, 30, 110, 60, 0.8);
      d.slam(s.points, 64, y, size, u - 0.35);
      d.shine(s.points, 64, y, size, ramp(u, 0.8, 1.3));
      d.shake(u - 0.48, 4);
    },
  },

  /** Nobody has scored: the voice falls to a flat line and the snow comes. */
  "dead-air": {
    durS: 1.5,
    enter: "dissolve",
    exit: "dissolve",
    draw(d, s) {
      const { t } = s;
      const die = 0.42;
      const life = Math.max(0, 1 - ramp(t, 0.08, die));
      const u = t - die;
      if (u < 0) {
        snow(d, t, 9 * (1 - life), 0.5 * (1 - life));
        trace(d, 16, 13 * life, t, 15);
        d.glow(128 * ramp(t, 0, die), 16, 20, 9);
        return;
      }
      snow(d, t, 6, 0.55);
      // the picture slips, and a bar rolls through it
      const roll = (t * 60) % 48 - 8;
      d.rect(0, roll, 128, 6, 4, ADD);
      const slip = Math.floor(t * 9) % 4 === 0 ? 3 : 0;
      const title = titleFor(s.caption);
      d.rect(28, 1, 72, 17, 0);
      d.slam(s.caption, 64 + slip, 3, title, u);
      if (slip) d.rect(0, 8, 128, 1, 9, ADD);
      const line = lineFor(s.sub);
      if (u > 0.25) {
        d.rect(18, 20, 92, 11, 0);
        if (u > 0.42 || Math.floor(u * 20) % 2) d.printC(s.sub, 64, 21, line);
      }
      d.rect(0, 18, 128, 1, 15 - 6 * ramp(u, 0, 0.4));
      d.shake(u - SLAM_S, 3);
      d.flash(12 * (1 - ramp(u, 0, 0.1)));
    },
  },

  /** And while it lasts, they switch off, one window at a time, down to the
   * last one listening. */
  "tuned-out": {
    durS: 1.4,
    enter: "push-up",
    exit: "dissolve",
    draw(d, s) {
      const { t } = s;
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 12; c++) {
          const i = r * 12 + c;
          // beside the words they hold out longest
          const off = c < 3 ? 0.3 + rnd(i * 3 + 5) * 0.95 : 0.08 + rnd(i * 3 + 5) * 0.5;
          const x = 1 + c * 10.7;
          const y = 1 + r * 11;
          const k = t - off;
          const on = i === 14 || k < 0;
          d.rect(x, y, 9, 9, 3);
          d.rect(x, y + 9, 9, 1, 5);
          if (on) {
            d.gradient(x + 1, y + 1, 7, 7, 14, 9);
            // someone by the set, a lampshade, a curtain
            const who = Math.floor(rnd(i + 70) * 3);
            if (who === 0) {
              d.disc(x + 4, y + 4, 1.3, 1);
              d.rect(x + 2, y + 6, 5, 2, 1);
            } else if (who === 1) {
              d.rect(x + 2, y + 2, 4, 2, 15);
              d.rect(x + 4, y + 4, 1, 4, 3);
            } else d.rect(x + 1, y + 1, 2, 7, 6);
            d.rect(x + 4, y + 1, 1, 7, 3);
          } else {
            d.rect(x + 1, y + 1, 7, 7, k < 0.05 ? 15 : 1);
            if (k < 0.16 && k > 0.05) d.rect(x + 1, y + 4, 7, 1, 11);
          }
        }
      const u = t - 0.44;
      makeRoom(d, u, 81, 47, 0.22);
      award(d, s, u, 81, 92);
    },
  },

  /** The left outlane, lit: a pull of the cord, it catches, and the ball is
   * thrown back up. It runs on beside the words, shaking and smoking. */
  generator: {
    durS: 1.45,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const fire = 0.38;
      const u = t - fire;
      const aside = ease.inOut(ramp(u, 0.14, 0.34));
      const tug = t < 0.15 ? ramp(t, 0.05, 0.11) : t < 0.27 ? 1 - ramp(t, 0.15, 0.24) : 1 - ramp(t, 0.32, 0.38) * 0.9;
      const judder = u < 0 ? (tug > 0.5 ? Math.sin(t * 80) * 0.8 : 0) : Math.sin(t * 70) * (2 * Math.exp(-u * 3) + 0.8);
      const x = lerp(36, 3, aside) + judder;
      const y = 4 + Math.abs(Math.sin(t * 52)) * (u > 0 ? 1 : 0);
      if (u > 0) {
        d.glow(x + 30, 16, 80, 8 * (1 - ramp(u, 0, 0.6)) + 3);
        for (let i = 0; i < 7; i++) {
          // smoke rolls back over the top of it
          const k = (u * 1.5 + i / 7) % 1;
          if (u * 1.5 < k) continue;
          d.disc(x + 5 + k * 44, 5 - k * 5 + Math.sin(i * 3 + t * 5) * 1.5, 2.5 + k * 5, 10 * (1 - k * 0.8), MAX);
        }
      }
      const set = art("generator");
      d.carve(set, x, y);
      d.sprite(set, x, y, 0, 0, u < 0 ? -3 : 1.5);
      // the flywheel, slowed enough to see it turn, and the cord that starts it
      const a = u < 0 ? t * 6 * tug : 3 + u * 11;
      for (let i = 0; i < 5; i++) {
        const b = a + (i / 5) * TAU;
        d.limb(x + 39, y + 15, 1.5, x + 39 + Math.cos(b) * 8, y + 15 + Math.sin(b) * 8, 1, u < 0 ? 8 : 13);
      }
      d.disc(x + 39, y + 15, 2.5, 15);
      if (u < 0.1) {
        const pull = x + 46 + tug * 30;
        d.line(x + 40, y + 14, pull, 12 - tug * 4, 13);
        d.limb(pull, 9 - tug * 4, 1.3, pull, 16 - tug * 4, 1.3, 15);
      }
      if (u > 0) {
        d.sparks(x + 39, y + 15, u, 610, 26, 110, 50, 0.7);
        d.sparks(x + 39, y + 24, (u % 0.3) + 0.02, 650 + Math.floor(u / 0.3) * 40, 8, 50, 80, 0.3);
        // and the ball goes back up the lane
        const by = 26 - ramp(u, 0, 0.24) * 60;
        for (let i = -1; i <= 1; i++) d.line(12 + i * 3, by + 4, 12 + i * 3, by + 26 - 6 * Math.abs(i), 11 - 3 * Math.abs(i), 0);
        steelBall(d, 12, by, 6);
      }
      d.flash(14 * (1 - ramp(u, 0, 0.14)) * (u > 0 ? 1 : 0));
      d.shake(u, 4, 0.3);
      const w = u - 0.26;
      makeRoom(d, w, 93, 30);
      d.slam(s.caption, 92, 3, lineFor(s.caption, 70), w);
      d.slam(s.sub, 92, 15, titleFor(s.sub, 70), w - 0.2);
      d.shine(s.sub, 92, 15, titleFor(s.sub, 70), ramp(w, 0.45, 0.8));
      d.shake(w - 0.2 - SLAM_S, 3);
    },
  },

  /** The right outlane, lit: out of the door, down the back stairs, and in
   * again on the left. */
  "side-door": {
    durS: 1.5,
    enter: "push-right",
    draw(d, s) {
      const { t } = s;
      const open = ease.out(ramp(t, 0.02, 0.2)) * (1 - 0.12 * Math.abs(Math.sin(t * 6)) * ramp(t, 0.5, 0.8));
      const u = t - 0.6;
      // the light from inside falls down the steps
      d.beam(117, 4, Math.PI - 0.24, 0.42 * open + 0.02, 130, 9 * open, 0, MAX);
      for (let i = 0; i < 6; i++) {
        const x = 86 - i * 18;
        const y = 12 + i * 4;
        d.rect(x - 1, y, 20, 32 - y, 0);
        d.gradient(x, y + 2, 18, 30 - y, 6 - i * 0.6, 1);
        d.rect(x, y, 18, 1, 15 - i * 1.3);
        d.rect(x, y + 1, 18, 1, 9 - i);
        d.rect(x, y + 2, 1, 30 - y, 8 - i);
      }
      d.rect(104, 12, 24, 20, 0);
      d.gradient(105, 14, 23, 18, 7, 1);
      d.rect(105, 12, 23, 1, 15);
      d.rect(105, 13, 23, 1, 9);
      // the doorway, and the door swinging back from it
      d.rect(107, 0, 19, 12, 0);
      d.rect(125 - 16 * open, 0, 16 * open, 12, 15);
      d.rect(108, 0, 16 * (1 - open) + 1, 12, 6);
      d.rect(107, 0, 1, 12, 9);
      d.rect(126, 0, 1, 12, 9);
      d.glow(116, 5, 40, 10 * open * (1 - 0.6 * ramp(t, 0.3, 0.8)));
      makeRoom(d, u, 46, 47, 0.5);
      // one bounce to a step, and it goes on down behind the words
      const step = Math.max(0, t - 0.14) * 9;
      const n = Math.floor(step);
      const f = step - n;
      const bx = 113 - step * 18;
      const by = 6.5 + Math.min(5, n) * 4 + (n ? 4 * f * f - 30 * f * (1 - f) : 4 * f * f - 10 * f * (1 - f));
      if (bx > -12) {
        d.limb(bx + 14, by - 3, 0, bx, by, 3.4, 7, MAX);
        d.disc(bx, by, 6, 0);
        steelBall(d, bx, by, 5.3);
        if (f < 0.3 && n > 0) d.sparks(bx + 18 * f, by + 5, f / 9 + 0.01, n * 40, 9, 60, 60, 0.15);
      }
      award(d, s, u, 47, 92);
    },
  },

  /** Closedown: the city goes to bed, and so does the cat. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 5, 30, -1.5, 0, 9);
      const late = ramp(t, 0.3, 2);
      moon(d, 21, 12 + 3 * late, 13, 15 - 3 * late);
      street(d, art, 12, 13, 0.55 * (1 - late), -3 - 2 * late);
      const x = lerp(46, 9, ramp(t, 0, 0.85));
      // the ledge
      d.rect(0, 26, 52, 6, 0);
      d.rect(0, 27, 50, 1, 13);
      d.rect(0, 28, 50, 1, 7);
      d.rect(0, 29, 50, 3, 3);
      for (let i = 0; i < 5; i++) d.rect(5 + i * 11, 29, 1, 3, 1);
      if (t < 0.85) {
        d.carve(art("walk"), x, 12, t * 9, 1, 0, true);
        d.sprite(art("walk"), x, 12, t * 9, 0, 0, true);
      } else if (t < 1.35) {
        const pose = t < 1.1 ? 1 : 2;
        d.carve(art("cat"), 10, 1, pose);
        d.sprite(art("cat"), 10, 1, pose);
      } else {
        const breath = Math.floor((t - 1.35) * 2.2) % 2;
        d.carve(art("nap"), 8, 15, breath);
        d.sprite(art("nap"), 8, 15, breath);
        for (let i = 0; i < 2; i++) {
          const k = (t - 1.45 - i * 0.45) / 0.9;
          if (k > 0 && k < 1) letter(d, "Z", 36 + k * 6 + Math.sin(k * 7) * 2, 14 - k * 11, 1, 1, 14 * (1 - k * k), i ? STYLE.tiny.font : STYLE.small.font);
        }
      }
      prize(d, s.caption, s.points, t - 0.35, 90, 75);
    },
  },
};

/** The telephone with its handset `up` dots off the hook and the lamp in its
 * dial going round. */
function telephone(d: Dots, art: Art, x: number, y: number, up: number, tip: number, t: number): void {
  d.sprite(art("phone"), x, y);
  const hole = Math.floor(t * 12) % 9;
  const a = -Math.PI / 2 + (hole / 9) * TAU;
  d.disc(x + 23.5 + Math.cos(a) * 6.2, y + 15 + Math.sin(a) * 6.2, 1.4, 15);
  const hand = art("handset");
  d.carve(hand, x - 1 + tip, y - 3 - up);
  d.sprite(hand, x - 1 + tip, y - 3 - up);
}

/** A heart about a point, `r` dots across each way; `round` shades it. */
function heart(d: Dots, cx: number, cy: number, r: number, level: number, round: number, solid = false): void {
  const y1 = Math.min(31, Math.ceil(cy + r * 1.1));
  const x1 = Math.min(127, Math.ceil(cx + r * 1.2));
  for (let y = Math.max(0, Math.floor(cy - r * 1.1)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - r * 1.2)); x <= x1; x++) {
      const nx = ((x - cx) / r) * 1.12;
      const ny = (-(y - cy) / r) * 1.12 + 0.12;
      const k = nx * nx + ny * ny - 1;
      const inside = k * k * k - nx * nx * ny * ny * ny;
      if (inside > 0) continue;
      if (!round) {
        d.plot(x, y, level, solid ? OVER : MAX);
        continue;
      }
      const hx = nx + 0.5;
      const hy = ny - 0.5;
      const lit = 1 - 0.28 * (nx + 0.5) + 0.2 * ny - (inside > -0.02 ? 0.25 : 0);
      d.plot(x, y, level * Math.min(1, lit * 0.78) + 9 * Math.max(0, 1 - (hx * hx + hy * hy) * 9));
    }
}

/** A telephone dial too big for the panel. `turn` is how far round it is wound. */
function dial(d: Dots, cx: number, cy: number, r: number, turn: number, t: number): void {
  const x1 = Math.min(127, Math.ceil(cx + r + 1));
  for (let y = 0; y < 32; y++)
    for (let x = 0; x <= x1; x++) {
      const dx = (x - cx) / r;
      const dy = (y - cy) / r;
      const q = Math.sqrt(dx * dx + dy * dy);
      if (q > 1) continue;
      // brushed metal: two fans of light that stand still, top left the brighter
      const fan = Math.max(0, Math.abs(dx * 0.72 + dy * 0.7) / (q + 0.01) - 0.55);
      let v = 5 + 8 * fan * (dx + dy < 0 ? 1.3 : 0.8);
      if (q > 0.94) v = 14 - 5 * (dx + dy);
      else if (q < 0.4) v = q > 0.35 ? 3 : q > 0.3 ? 13 : 9 - 5 * (dx + dy);
      d.plot(x, y, v);
    }
  for (let i = 0; i < 10; i++) {
    const a = 1.3 + i * 0.5 + turn;
    const x = cx + Math.cos(a) * r * 0.72;
    const y = cy + Math.sin(a) * r * 0.72;
    d.disc(x, y, 4.1, 14);
    d.disc(x + 0.4, y + 0.4, 3.4, 1);
  }
  // the lamp under the middle, and the stop
  const beat = 1 - ramp(t % 0.4, 0, 0.3);
  d.glow(cx, cy, 20, 9 * beat);
  d.disc(cx, cy, 4.5, 8 + 7 * beat);
  d.limb(cx + r * 0.66, cy + r * 0.36, 1.2, cx + r * 1.12, cy + r * 0.5, 1.2, 0);
  d.limb(cx + r * 0.66, cy + r * 0.34, 0.8, cx + r * 1.12, cy + r * 0.48, 0.8, 15);
}
/** A tape reel, turning. */
function reel(d: Dots, cx: number, cy: number, r: number, turn: number): void {
  d.disc(cx, cy, r, 0);
  d.ring(cx, cy, r, 1.5, 13);
  d.disc(cx, cy, r - 2, 7);
  for (let i = 0; i < 3; i++) {
    const a = turn + (i / 3) * TAU;
    d.disc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.27, 0);
  }
  d.disc(cx, cy, 2.4, 15);
  d.plot(cx, cy, 0);
}

/** Who else is up: where the eyes are, and how big. */
const OWLS = [48, 6, 2.6, 78, 4, 1.8, 104, 7, 3.2, 62, 17, 3.4, 92, 17, 2.4, 114, 20, 1.8, 46, 27, 1.8, 82, 27, 3, 108, 28, 2.4];
const TITLE_LINES = ["SMALL", "HOURS"];
const DIAL = ["88", "92", "96", "100", "104", "108"];
const DIAL_INK = { font: STYLE.small.font, shade: 15 };
const HOURS = ["0", "1", "2", "3", "4", "5"];
/** The five bands of the arch, and how bright each is once it is lit. */
const ARCH = [14, 11, 8, 12, 6];

const TOP_REQUEST = rules.phone.items[rules.phone.items.length - 1];

const book: SceneBook = {
  scenes,
  /** The mast over the roofs, calling; the record under the show; the sun
   * under the chorus. */
  ambient(d, t, art, mode) {
    if (mode === "DAWN CHORUS") {
      // cut back to hard edges: this low, a soft one is only haze
      d.rays(86, 24, 14, t * 0.3, 14, 10);
      d.rect(0, 0, 128, 32, 10, SUB);
      d.disc(86, 24, 13, 0);
      d.ring(86, 24, 11 + 0.6 * Math.sin(t * 2), 2, 4);
      d.disc(86, 24, 7.5, 4);
      return;
    }
    if (mode) {
      record(d, 114, 11, 21, t * 2.5, 1, 0.3, 0.27);
      trace(d, 12, 8, t * 0.18, 3);
      return;
    }
    d.stars(t, 5, 22, -1, 0, 4);
    const beat = t % 2.4;
    d.ring(112, 4, beat * 34, 2, 4 * (1 - beat / 2.4), MAX);
    d.ring(112, 4, (beat + 1.2) * 34, 2, 4 * (1 - (beat + 1.2) / 2.4), MAX);
    farTown(d, art, t * 0.8, 20);
    mast(d, 112, 4, 31, 7, 4);
    d.disc(112, 4, 1.5, beat < 0.25 ? 4 : 2);
  },
  attract: [
    ["signal-boost", { caption: "SIGNAL BOOST", value: rules.dial.boostPoints }],
    ["on-air", { caption: "ON AIR", sub: `ALL SCORES ×${rules.onAir.scoreFactor}` }],
    ["bside", { caption: TOP_REQUEST.name, value: TOP_REQUEST.points }],
    ["chorus", { caption: "DAWN CHORUS", sub: `ALL SCORES ×${rules.dawnChorus.scoreFactor}` }],
  ],
};
export default book;
