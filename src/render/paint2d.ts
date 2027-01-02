/**
 * Painted parts for the 2D renderer (STYLE-GUIDE §7). Everything here runs
 * ONCE per display scale, into bitmaps:
 *
 *  - `bakeField` paints the parts that never move (bumper bodies, sling
 *    plastics, insert lenses, target slots, magnet caps, their shadows) onto
 *    the playfield raster, so they cost nothing per frame. On a table with
 *    moving art beneath them `bakeFixtures` puts them on clear film instead;
 *  - `buildSprites` pre-renders the parts that do move or light up, so a
 *    frame is a handful of bitmap blits with no gradients or path fills.
 *
 * Painting detail therefore has a load cost only. Keep it that way: nothing
 * in this file may be called from the per-frame path.
 */
import { FLIPPER, type FlipperSide, type Pt } from "../table/geometry";
import type { ElementsSnapshot, TableRenderData } from "./Renderer";
import { hexColor, rgbTriplet, roundCorners } from "./shape";

const INK = "#07080d";
const TAU = Math.PI * 2;

export interface PartPalette {
  /** Table accent pair (slings, targets, flipper rubber, lane lamps). */
  accent: string;
  accentDeep: string;
  accentRgb: string;
  /** Pop-bumper cap pair. */
  bumper: string;
  bumperDeep: string;
  bumperRgb: string;
}

/** A bitmap plus the table-space rectangle (m) it covers around its origin. */
export interface Sprite {
  img: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PartSprites {
  flipper: Record<FlipperSide, Sprite>;
  flipperShadow: Record<FlipperSide, Sprite>;
  bumperLit: Sprite[];
  slingLit: Sprite[];
  /** Bodies of the bumpers and slings that belong to scenery: they come and
   * go, so they are not baked. Gaps for the ones that always stand. */
  bumperBody: (Sprite | undefined)[];
  slingBody: (Sprite | undefined)[];
  targetUp: Sprite[];
  spinner: Sprite;
  disc: Sprite[];
  ballShadow: Sprite;
  /** Lit insert per "r, g, b" colour. */
  lens: Map<string, Sprite>;
}

type Ctx = CanvasRenderingContext2D;

export function drawSprite(ctx: Ctx, s: Sprite, x: number, y: number): void {
  ctx.drawImage(s.img, x + s.x, y + s.y, s.w, s.h);
}

/** Canvas covering [-hw, hw] × [-hh, hh] m around the origin, drawn in metres. */
function sprite(hw: number, hh: number, pxPerM: number, paint: (c: Ctx) => void): Sprite {
  const img = document.createElement("canvas");
  img.width = Math.max(1, Math.ceil(hw * 2 * pxPerM));
  img.height = Math.max(1, Math.ceil(hh * 2 * pxPerM));
  const c = img.getContext("2d")!;
  c.setTransform(img.width / (hw * 2), 0, 0, img.height / (hh * 2), img.width / 2, img.height / 2);
  c.lineJoin = "round";
  c.lineCap = "round";
  paint(c);
  return { img, x: -hw, y: -hh, w: hw * 2, h: hh * 2 };
}

function ramp(g: CanvasGradient, ...stops: [number, string][]): CanvasGradient {
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function trace(c: Ctx, pts: readonly Pt[], close = true): void {
  c.beginPath();
  pts.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y)));
  if (close) c.closePath();
}

function centroid(pts: readonly Pt[]): Pt {
  return {
    x: pts.reduce((a, v) => a + v.x, 0) / pts.length,
    y: pts.reduce((a, v) => a + v.y, 0) / pts.length,
  };
}

function disc(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
}

/**
 * Only the blurred shadow of whatever `draw` paints, offset (dx, dy) m and
 * softened by `blur` m. The shape itself is pushed off-canvas and its shadow
 * pulled back, which works in every browser (the canvas `filter` property
 * does not). Shadow offsets ignore the transform, hence the device pixels.
 */
function shadowOnly(c: Ctx, dx: number, dy: number, blur: number, alpha: number, draw: () => void): void {
  const away = 10_000;
  const m = c.getTransform();
  const scale = Math.hypot(m.a, m.b);
  c.save();
  c.shadowColor = `rgba(3, 3, 8, ${alpha})`;
  c.shadowBlur = blur * scale * 2;
  c.shadowOffsetX = dx * scale + away;
  c.shadowOffsetY = dy * scale;
  c.setTransform(m.a, m.b, m.c, m.d, m.e - away, m.f);
  c.fillStyle = "#000";
  draw();
  c.restore();
}

/**
 * Shrink a convex polygon by an even margin (m): every edge moves inwards and
 * neighbours re-intersect. Scaling about the centroid would leave a long thin
 * triangle with uneven margins.
 */
function inset(pts: readonly Pt[], by: number): Pt[] {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    area += a.x * b.y - b.x * a.y;
  }
  const dir = area > 0 ? 1 : -1;
  const edges = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    return { x: a.x - uy * by * dir, y: a.y + ux * by * dir, ux, uy };
  });
  return edges.map((e, i) => {
    const p = edges[(i + n - 1) % n];
    const det = p.ux * e.uy - p.uy * e.ux;
    if (Math.abs(det) < 1e-6) return { x: e.x, y: e.y };
    const t = ((e.x - p.x) * e.uy - (e.y - p.y) * e.ux) / det;
    return { x: p.x + p.ux * t, y: p.y + p.uy * t };
  });
}

/** Polished screw / post cap: one chrome ramp, one slot, one glint. */
function screw(c: Ctx, x: number, y: number, r: number): void {
  disc(c, x, y, r);
  c.fillStyle = ramp(
    c.createLinearGradient(x - r, y - r, x + r, y + r),
    [0, "#ffffff"],
    [0.5, "#aeb6c8"],
    [1, "#3a4050"],
  );
  c.fill();
  c.lineWidth = r * 0.28;
  c.strokeStyle = INK;
  c.stroke();
  c.beginPath();
  c.moveTo(x - r * 0.5, y + r * 0.35);
  c.lineTo(x + r * 0.5, y - r * 0.35);
  c.lineWidth = r * 0.26;
  c.strokeStyle = "rgba(7, 8, 13, 0.75)";
  c.stroke();
}

// ── pop bumpers ─────────────────────────────────────────────────────────

/** Cap face shared by the resting and lit versions: dome, printed rays, hub. */
function bumperCap(c: Ctx, r: number, hot: string, mid: string, deep: string, ray: string): void {
  const capR = r * 0.8;
  disc(c, 0, 0, capR);
  c.fillStyle = ramp(
    c.createRadialGradient(-capR * 0.35, -capR * 0.4, capR * 0.08, 0, 0, capR),
    [0, hot],
    [0.5, mid],
    [1, deep],
  );
  c.fill();
  c.save();
  c.clip();
  // screened sunburst, every other wedge
  c.fillStyle = ray;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - 0.16;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, capR, a, a + TAU / 20);
    c.closePath();
    c.fill();
  }
  c.restore();
  // moulded step between the rim and the crown
  disc(c, 0, 0, capR * 0.62);
  c.lineWidth = r * 0.05;
  c.strokeStyle = "rgba(7, 8, 13, 0.35)";
  c.stroke();
  c.beginPath();
  c.arc(0, 0, capR * 0.62, Math.PI * 0.95, Math.PI * 1.6);
  c.strokeStyle = "rgba(255, 255, 255, 0.55)";
  c.stroke();
  disc(c, 0, 0, capR);
  c.lineWidth = r * 0.07;
  c.strokeStyle = INK;
  c.stroke();
  // gloss crescent toward the key light
  c.beginPath();
  c.arc(0, 0, capR * 0.84, Math.PI * 1.02, Math.PI * 1.52);
  c.lineWidth = r * 0.09;
  c.strokeStyle = "rgba(255, 255, 255, 0.8)";
  c.stroke();
}

function bakeBumper(c: Ctx, r: number, p: PartPalette): void {
  // metal skirt: a bright ring falling into shade away from the key light
  disc(c, 0, 0, r);
  c.fillStyle = ramp(
    c.createLinearGradient(-r, -r, r, r),
    [0, "#f4f6fb"],
    [0.45, "#7c859b"],
    [1, "#171922"],
  );
  c.fill();
  c.lineWidth = 0.002;
  c.strokeStyle = INK;
  c.stroke();
  disc(c, 0, 0, r * 0.88);
  c.fillStyle = "#14161f";
  c.fill();
  bumperCap(c, r, "#ffffff", p.bumper, p.bumperDeep, "rgba(7, 8, 13, 0.2)");
  bumperHub(c, r);
}

/** Brass button at the centre of a bumper cap. */
function bumperHub(c: Ctx, r: number): void {
  const h = r * 0.24;
  disc(c, 0, 0, h);
  c.fillStyle = ramp(
    c.createRadialGradient(-h * 0.4, -h * 0.4, h * 0.1, 0, 0, h),
    [0, "#fff4d6"],
    [0.55, "#e0b64e"],
    [1, "#7a5d1a"],
  );
  c.fill();
  c.lineWidth = 0.0013;
  c.strokeStyle = INK;
  c.stroke();
}

// ── slingshots ──────────────────────────────────────────────────────────

const SLING_ROUND = 0.012;

/** Sling top plastic: printed face, bevel, motif bolt, all inside the rubber. */
function slingPlastic(c: Ctx, verts: readonly Pt[], top: string, low: string, motif: string): void {
  const face = roundCorners(inset(verts, 0.0052), SLING_ROUND * 0.7);
  const ys = verts.map((v) => v.y);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  trace(c, face);
  c.fillStyle = ramp(c.createLinearGradient(0, y0, 0, y1), [0, top], [1, low]);
  c.fill();
  c.save();
  c.clip();
  // screened chevrons climbing the plastic toward the kicking face
  const cx = verts.reduce((a, v) => a + v.x, 0) / verts.length;
  c.strokeStyle = motif;
  c.lineWidth = 0.0032;
  for (let i = 0; i < 5; i++) {
    const y = y0 + 0.03 + i * 0.0125;
    c.beginPath();
    c.moveTo(cx - 0.032, y + 0.016);
    c.lineTo(cx, y);
    c.lineTo(cx + 0.032, y + 0.016);
    c.stroke();
  }
  c.restore();
  trace(c, face);
  c.lineWidth = 0.0014;
  c.strokeStyle = "rgba(255, 255, 255, 0.45)";
  c.stroke();
}

/** Stretched rubber ring: hugs the physics edge exactly, painted inwards. */
function slingRubber(c: Ctx, verts: readonly Pt[]): void {
  c.save();
  trace(c, roundCorners(verts, SLING_ROUND));
  c.clip();
  // clipped to the outline, so each stroke shows half its width
  for (const [w, col] of [
    [0.0135, INK],
    [0.0108, "#9aa2b6"],
    [0.0066, "#f4f6fb"],
    [0.0028, INK],
  ] as const) {
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  c.restore();
}

function bakeSling(c: Ctx, verts: readonly Pt[], p: PartPalette): void {
  trace(c, roundCorners(verts, SLING_ROUND));
  c.fillStyle = "#14161f";
  c.fill();
  slingPlastic(c, verts, p.accent, p.accentDeep, "rgba(7, 8, 13, 0.28)");
  slingRubber(c, verts);
  for (const q of inset(verts, 0.0098)) screw(c, q.x, q.y, 0.0036);
}

// ── inserts ─────────────────────────────────────────────────────────────

/** Unlit plastic insert, flush in the wood: bezel, tinted facets, one gloss. */
function bakeLens(c: Ctx, x: number, y: number, r: number, rgb: string): void {
  disc(c, x, y, r + 0.0013);
  c.fillStyle = INK;
  c.fill();
  disc(c, x, y, r);
  c.fillStyle = "#161826";
  c.fill();
  c.fillStyle = ramp(
    c.createRadialGradient(x + r * 0.3, y + r * 0.35, r * 0.05, x, y, r),
    [0, `rgba(${rgb}, 0.8)`],
    [1, `rgba(${rgb}, 0.32)`],
  );
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = "rgba(255, 255, 255, 0.09)";
  c.lineWidth = r * 0.08;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 6;
    c.beginPath();
    c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.stroke();
  }
  c.restore();
  c.beginPath();
  c.arc(x, y, r * 0.72, Math.PI * 1.05, Math.PI * 1.5);
  c.lineWidth = r * 0.16;
  c.strokeStyle = "rgba(255, 255, 255, 0.5)";
  c.stroke();
  // lower-right lip catching light: the insert sits IN the field
  c.beginPath();
  c.arc(x, y, r + 0.0009, 0, Math.PI * 0.55);
  c.lineWidth = 0.0009;
  c.strokeStyle = "rgba(215, 220, 232, 0.6)";
  c.stroke();
}

/** The same insert with the lamp on: white-hot core bleeding to full colour. */
function litLens(pxPerM: number, rgb: string): Sprite {
  const r = 0.01;
  return sprite(r * 1.1, r * 1.1, pxPerM, (c) => {
    disc(c, 0, 0, r);
    c.fillStyle = ramp(
      c.createRadialGradient(0, 0, r * 0.05, 0, 0, r),
      [0, "#ffffff"],
      [0.45, `rgba(${rgb}, 1)`],
      [1, `rgba(${rgb}, 0.85)`],
    );
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = "rgba(255, 255, 255, 0.35)";
    c.lineWidth = r * 0.08;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 6;
      c.beginPath();
      c.moveTo(-Math.cos(a) * r, -Math.sin(a) * r);
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.stroke();
    }
    c.restore();
  });
}

// ── flippers ────────────────────────────────────────────────────────────

/** Bat outline inset by `m` metres, pivot at the origin, pointing +x. */
function batPath(c: Ctx, m: number): void {
  const r = FLIPPER.baseRadius - m;
  const t = 0.007 - m;
  const L = FLIPPER.length - m;
  const round = Math.min(t * 0.9, 0.0055);
  c.beginPath();
  c.arc(0, 0, r, Math.PI / 2, -Math.PI / 2);
  c.arcTo(L, -t, L, 0, round);
  c.arcTo(L, t, 0, r, round);
  c.closePath();
}

function paintFlipper(c: Ctx, p: PartPalette): void {
  // rubber ring in the table accent, then the cast brass bat inside it
  batPath(c, 0);
  c.fillStyle = ramp(
    c.createLinearGradient(0, -FLIPPER.baseRadius, 0, FLIPPER.baseRadius),
    [0, p.accent],
    [1, p.accentDeep],
  );
  c.fill();
  c.lineWidth = 0.0022;
  c.strokeStyle = INK;
  c.stroke();
  batPath(c, 0.0032);
  c.fillStyle = ramp(
    c.createLinearGradient(0, -0.009, 0, 0.009),
    [0, "#fff0bd"],
    [0.45, "#e0b64e"],
    [1, "#7a5d1a"],
  );
  c.fill();
  c.lineWidth = 0.0011;
  c.strokeStyle = INK;
  c.stroke();
  // milled flute down the bat
  c.beginPath();
  c.moveTo(0.015, 0.0006);
  c.lineTo(FLIPPER.length - 0.011, 0.0004);
  c.lineWidth = 0.0021;
  c.strokeStyle = "rgba(90, 66, 16, 0.65)";
  c.stroke();
  c.beginPath();
  c.moveTo(0.015, 0.0017);
  c.lineTo(FLIPPER.length - 0.011, 0.0014);
  c.lineWidth = 0.0007;
  c.strokeStyle = "rgba(255, 246, 214, 0.8)";
  c.stroke();
  screw(c, 0, 0, 0.0056);
}

function flipperSprite(side: FlipperSide, pxPerM: number, paint: (c: Ctx) => void): Sprite {
  const hw = FLIPPER.length + 0.006;
  const hh = FLIPPER.baseRadius + 0.006;
  return sprite(hw, hh, pxPerM, (c) => {
    if (side === "right") c.scale(-1, 1);
    paint(c);
  });
}

// ── entry points ────────────────────────────────────────────────────────

/** Soft additive pool baked around a part that is always faintly lit. */
function pool(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  disc(c, x, y, r);
  c.fillStyle = ramp(
    c.createRadialGradient(x, y, 0, x, y, r),
    [0, `rgba(${rgb}, ${alpha})`],
    [1, `rgba(${rgb}, 0)`],
  );
  c.fill();
  c.restore();
}

/** A sling with the light and the shadow it casts on the field. */
function standSling(c: Ctx, verts: readonly Pt[], p: PartPalette): void {
  const mid = centroid(verts);
  pool(c, mid.x, mid.y, 0.085, p.accentRgb, 0.22);
  shadowOnly(c, 0.005, 0.009, 0.004, 0.6, () => {
    trace(c, roundCorners(verts, SLING_ROUND));
    c.fill();
  });
  bakeSling(c, verts, p);
}

/** A bumper with the light and the shadow it casts on the field. */
function standBumper(c: Ctx, b: { x: number; y: number; r: number }, p: PartPalette): void {
  pool(c, b.x, b.y, b.r * 2.5, p.bumperRgb, 0.24);
  shadowOnly(c, 0.006, 0.011, 0.005, 0.65, () => {
    disc(c, b.x, b.y, b.r);
    c.fill();
  });
  c.save();
  c.translate(b.x, b.y);
  bakeBumper(c, b.r, p);
  c.restore();
}

/**
 * Paint every immovable part onto a playfield raster. `c` is in pixels and
 * comes back that way.
 */
export function bakeField(c: Ctx, pxPerM: number, el: ElementsSnapshot, p: PartPalette): void {
  c.save();
  c.setTransform(pxPerM, 0, 0, pxPerM, 0, 0);
  c.lineJoin = "round";
  c.lineCap = "round";

  for (const r of el.rollovers) bakeLens(c, r.x, r.y, 0.01, p.accentRgb);
  for (const l of el.lamps) bakeLens(c, l.x, l.y, 0.01, l.rgb);

  // dropped targets leave a dark slot with a lit lower lip
  for (const t of el.targets) {
    c.beginPath();
    c.rect(t.x - t.hw, t.y - t.hh, t.hw * 2, t.hh * 2);
    c.fillStyle = "#08090f";
    c.fill();
    c.lineWidth = 0.0013;
    c.strokeStyle = "rgba(127, 143, 201, 0.55)";
    c.stroke();
  }

  // scenery comes and goes: its slings and bumpers are sprites instead
  for (const s of el.slings) if (!s.set) standSling(c, s.verts, p);
  for (const b of el.bumpers) if (!b.set) standBumper(c, b, p);

  for (const m of el.magnets) {
    disc(c, m.x, m.y, 0.0085);
    c.fillStyle = INK;
    c.fill();
    disc(c, m.x, m.y, 0.0072);
    c.fillStyle = ramp(
      c.createRadialGradient(m.x - 0.0025, m.y - 0.0025, 0.0008, m.x, m.y, 0.0072),
      [0, "#fff4d6"],
      [0.5, "#e0b64e"],
      [1, "#7a5d1a"],
    );
    c.fill();
  }

  // spinner: the two posts and the axle stay put while the blade turns
  const sp = el.spinner;
  c.save();
  c.translate(sp.x, sp.y);
  c.rotate(sp.tilt ?? 0);
  shadowOnly(c, 0.003, 0.006, 0.0025, 0.5, () => {
    c.fillRect(-sp.halfW + 0.004, -0.0035, sp.halfW * 2 - 0.008, 0.007);
  });
  c.beginPath();
  c.moveTo(-sp.halfW + 0.002, 0);
  c.lineTo(sp.halfW - 0.002, 0);
  c.lineWidth = 0.0024;
  c.strokeStyle = INK;
  c.stroke();
  c.lineWidth = 0.0012;
  c.strokeStyle = "#d7dce8";
  c.stroke();
  c.restore();

  c.restore();
}

/**
 * The same parts on clear film rather than on the field, for a table whose
 * moving art slides about beneath them. Cut into the few pieces that carry
 * paint, so that a frame does not composite a table of empty film.
 */
export function bakeFixtures(w: number, h: number, pxPerM: number, el: ElementsSnapshot, p: PartPalette): Sprite[] {
  const film = document.createElement("canvas");
  film.width = w;
  film.height = h;
  bakeField(film.getContext("2d")!, pxPerM, el, p);
  return paintedBoxes(film).map((b) => {
    const img = document.createElement("canvas");
    img.width = b.w;
    img.height = b.h;
    img.getContext("2d")!.drawImage(film, -b.x, -b.y);
    return { img, x: b.x / pxPerM, y: b.y / pxPerM, w: b.w / pxPerM, h: b.h / pxPerM };
  });
}

/** Pre-render every part that moves or lights at the current display scale. */
export function buildSprites(pxPerM: number, el: ElementsSnapshot, p: PartPalette): PartSprites {
  const bat = (side: FlipperSide): Sprite => flipperSprite(side, pxPerM, (c) => paintFlipper(c, p));
  const batShadow = (side: FlipperSide): Sprite =>
    flipperSprite(side, pxPerM, (c) => {
      // no offset here: the bat turns, so the renderer offsets it in table space
      shadowOnly(c, 0, 0, 0.0022, 0.55, () => {
        batPath(c, 0);
        c.fill();
      });
    });

  const lens = new Map<string, Sprite>();
  for (const rgb of [p.accentRgb, ...el.lamps.map((l) => l.rgb)]) {
    if (!lens.has(rgb)) lens.set(rgb, litLens(pxPerM, rgb));
  }

  // something that stands on the field, painted where it stands
  const body = (at: Pt, reach: number, paint: (c: Ctx) => void): Sprite => {
    const s = sprite(reach, reach, pxPerM, (c) => {
      c.translate(-at.x, -at.y);
      paint(c);
    });
    return { ...s, x: s.x + at.x, y: s.y + at.y };
  };

  const halfW = Math.max(0.004, el.spinner.halfW - 0.005);
  return {
    flipper: { left: bat("left"), right: bat("right") },
    flipperShadow: { left: batShadow("left"), right: batShadow("right") },
    bumperLit: el.bumpers.map((b) =>
      sprite(b.r, b.r, pxPerM, (c) => bumperCap(c, b.r, "#ffffff", "#f2ffff", p.bumper, "rgba(255, 255, 255, 0.5)")),
    ),
    slingLit: el.slings.map((s) => {
      // authored in table space, so the sprite is offset to the sling's box
      const xs = s.verts.map((v) => v.x);
      const ys = s.verts.map((v) => v.y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const local = s.verts.map((v) => ({ x: v.x - cx, y: v.y - cy }));
      const sp = sprite(Math.max(...xs) - cx, Math.max(...ys) - cy, pxPerM, (c) =>
        slingPlastic(c, local, "#ffffff", p.accent, "rgba(255, 255, 255, 0.85)"),
      );
      return { ...sp, x: sp.x + cx, y: sp.y + cy };
    }),
    bumperBody: el.bumpers.map((b) =>
      b.set ? body(b, Math.max(b.r * 2.5, b.r + 0.03), (c) => standBumper(c, b, p)) : undefined,
    ),
    slingBody: el.slings.map(({ verts, set }) => {
      if (!set) return undefined;
      const mid = centroid(verts);
      const reach = Math.max(...verts.map((v) => Math.hypot(v.x - mid.x, v.y - mid.y)));
      return body(mid, Math.max(0.085, reach + 0.03), (c) => standSling(c, verts, p));
    }),
    targetUp: el.targets.map((t) =>
      sprite(t.hw + 0.007, t.hh + 0.009, pxPerM, (c) => {
        shadowOnly(c, 0.0025, 0.004, 0.002, 0.6, () => c.fillRect(-t.hw, -t.hh, t.hw * 2, t.hh * 2));
        c.beginPath();
        c.rect(-t.hw, -t.hh, t.hw * 2, t.hh * 2);
        c.fillStyle = ramp(
          t.hw < t.hh ? c.createLinearGradient(-t.hw, 0, t.hw, 0) : c.createLinearGradient(0, -t.hh, 0, t.hh),
          [0, "#ffffff"],
          [0.3, p.accent],
          [1, p.accentDeep],
        );
        c.fill();
        c.lineWidth = 0.0018;
        c.strokeStyle = INK;
        c.stroke();
        // bullseye stripe across the middle of the face
        c.fillStyle = "rgba(255, 255, 255, 0.85)";
        if (t.hw < t.hh) c.fillRect(-t.hw + 0.001, -0.0022, t.hw * 2 - 0.002, 0.0044);
        else c.fillRect(-0.0022, -t.hh + 0.001, 0.0044, t.hh * 2 - 0.002);
      }),
    ),
    spinner: sprite(halfW + 0.002, 0.009, pxPerM, (c) => {
      c.beginPath();
      c.roundRect(-halfW, -0.0075, halfW * 2, 0.015, 0.002);
      c.fillStyle = ramp(
        c.createLinearGradient(0, -0.0075, 0, 0.0075),
        [0, "#fff0bd"],
        [0.5, "#e0b64e"],
        [1, "#7a5d1a"],
      );
      c.fill();
      c.lineWidth = 0.0015;
      c.strokeStyle = INK;
      c.stroke();
      disc(c, 0, 0, Math.min(0.0048, halfW * 0.5));
      c.fillStyle = p.accent;
      c.fill();
      c.lineWidth = 0.001;
      c.stroke();
    }),
    disc: el.discs.map((d) =>
      sprite(d.r + 0.003, d.r + 0.003, pxPerM, (c) => {
        disc(c, 0, 0, d.r);
        c.lineWidth = 0.0046;
        c.strokeStyle = INK;
        c.stroke();
        c.lineWidth = 0.0028;
        c.strokeStyle = "#7c859b";
        c.stroke();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          for (const [w, col] of [
            [0.0034, INK],
            [0.0016, "#d7dce8"],
          ] as const) {
            c.beginPath();
            c.moveTo(Math.cos(a) * d.r * 0.35, Math.sin(a) * d.r * 0.35);
            c.lineTo(Math.cos(a) * d.r * 0.9, Math.sin(a) * d.r * 0.9);
            c.lineWidth = w;
            c.strokeStyle = col;
            c.stroke();
          }
        }
        // rim studs so slow rotation still reads
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          disc(c, Math.cos(a) * d.r, Math.sin(a) * d.r, 0.0011);
          c.fillStyle = "#ffffff";
          c.fill();
        }
      }),
    ),
    ballShadow: sprite(0.021, 0.021, pxPerM, (c) => {
      disc(c, 0, 0, 0.0205);
      c.fillStyle = ramp(
        c.createRadialGradient(0, 0, 0.006, 0, 0, 0.0205),
        [0, "rgba(3, 3, 8, 0.72)"],
        [0.5, "rgba(3, 3, 8, 0.45)"],
        [1, "rgba(3, 3, 8, 0)"],
      );
      c.fill();
    }),
    lens,
  };
}

/**
 * Square top-down face of a bumper cap, for the 3D cap to wear. Same paint
 * as the 2D bumper, so the two renderers match (STYLE-GUIDE §7).
 */
export function bumperFace(p: PartPalette, px = 128): HTMLCanvasElement {
  // the cap is 0.8 of a unit bumper: fill the square with it
  return sprite(0.8, 0.8, px / 1.6, (c) => {
    c.fillStyle = p.bumperDeep;
    c.fillRect(-1, -1, 2, 2);
    bumperCap(c, 1, "#ffffff", p.bumper, p.bumperDeep, "rgba(7, 8, 13, 0.2)");
    // outlines are in metres: paint the hub at real size, scaled up
    c.scale(40, 40);
    bumperHub(c, 1 / 40);
  }).img;
}

/** Half-width in metres of the square a `lensFace` covers. */
export const LENS_FACE = 0.0113;

/** An unlit insert lamp on its dark bezel, for the 3D renderer's floor discs. */
export function lensFace(rgb: string, px = 64): HTMLCanvasElement {
  return sprite(LENS_FACE, LENS_FACE, px / (LENS_FACE * 2), (c) => {
    c.fillStyle = INK;
    c.fillRect(-1, -1, 2, 2);
    bakeLens(c, 0, 0, 0.01, rgb);
  }).img;
}

/** A sling's painted top, stretched over its bounding box, for the 3D body. */
export function slingFace(verts: readonly Pt[], p: PartPalette, px = 192): HTMLCanvasElement {
  const xs = verts.map((v) => v.x);
  const ys = verts.map((v) => v.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const hh = Math.max(...ys) - cy;
  return sprite(Math.max(...xs) - cx, hh, px / (hh * 2), (c) => {
    c.fillStyle = "#9aa2b6"; // the sides sample the rim: rubber, never a hole
    c.fillRect(-1, -1, 2, 2);
    bakeSling(c, verts.map((v) => ({ x: v.x - cx, y: v.y - cy })), p);
  }).img;
}

/** Part colours for a table theme; Moondial's violet and cyan without one. */
export function partPalette(theme?: TableRenderData["theme"]): PartPalette {
  const accent = theme?.accent ?? 0x8c6bff;
  const bumper = theme?.bumper;
  return {
    accent: hexColor(accent),
    accentDeep: hexColor(theme?.accentDeep ?? 0x4e37a8),
    accentRgb: rgbTriplet(accent),
    bumper: hexColor(bumper ?? 0x2fc9d6),
    bumperDeep: hexColor(theme?.bumperDeep ?? 0x147986),
    bumperRgb: rgbTriplet(bumper ?? 0x52e0e8),
  };
}

/** What the dark looks like (STYLE-GUIDE §7): `ink` laid over the table at
 * `veil` strength, except for a pool round the ball that is quite clear out to
 * `clear` m and as dark as the rest at `reach` m. */
export const DARK = { ink: "4, 5, 10", veil: 0.8, clear: 0.05, reach: 0.17 } as const;

/**
 * The veil with the pool of light cut out of it, `reach` m either way. Its
 * rim is solid ink, to match whatever plain fill carries on from there.
 * `curve` turns a 0 to 1 depth of ink into the alpha to paint.
 */
export function darkPool(curve = (depth: number) => depth, px = 256): HTMLCanvasElement {
  return sprite(DARK.reach, DARK.reach, px / (DARK.reach * 2), (c) => {
    const g = c.createRadialGradient(0, 0, DARK.clear, 0, 0, DARK.reach);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      g.addColorStop(t, `rgba(${DARK.ink}, ${curve(t * t * (3 - 2 * t))})`);
    }
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
  }).img;
}

/**
 * A picture laid out twice along each way it scrolls. Any window on it is then
 * one plain blit, with no seam where it wraps round.
 */
export function layTwice(img: HTMLCanvasElement, w: number, h: number, across: boolean, down: boolean): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = across ? w * 2 : w;
  out.height = down ? h * 2 : h;
  const c = out.getContext("2d")!;
  for (let y = 0; y < out.height; y += h)
    for (let x = 0; x < out.width; x += w) c.drawImage(img, 0, 0, w, h, x, y, w, h);
  return out;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Pixels per cell when looking for the art on a mostly empty raster. */
const CELL = 8;

/** Which cells of a raster carry any art, row by row. */
function paintedCells(img: CanvasImageSource, w: number, h: number): { cols: number; rows: number; on: boolean[] } {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w / CELL);
  c.height = Math.ceil(h / CELL);
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, w / CELL, h / CELL);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  return {
    cols: c.width,
    rows: c.height,
    on: Array.from({ length: c.width * c.height }, (_, i) => px[i * 4 + 3] > 0),
  };
}

/** Pixel box of a run of cells, with one cell of slack each way: downscaling
 * can round a thin edge to zero. */
function cellBox(x0: number, y0: number, x1: number, y1: number, w: number, h: number): Box {
  const x = Math.max(0, (x0 - 1) * CELL);
  const y = Math.max(0, (y0 - 1) * CELL);
  return { x, y, w: Math.min(w, (x1 + 2) * CELL) - x, h: Math.min(h, (y1 + 2) * CELL) - y };
}

/**
 * Trim a transparent full-table raster to the pixels that carry art, so the
 * per-frame blit never composites empty glass. Returns the covered rectangle
 * in source pixels, or undefined for a blank raster.
 */
export function opaqueBounds(img: CanvasImageSource, w: number, h: number): Box | undefined {
  const { cols, on } = paintedCells(img, w, h);
  let x0 = cols;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  on.forEach((lit, i) => {
    if (!lit) return;
    x0 = Math.min(x0, i % cols);
    x1 = Math.max(x1, i % cols);
    y0 = Math.min(y0, Math.floor(i / cols));
    y1 = Math.max(y1, Math.floor(i / cols));
  });
  return x1 < 0 ? undefined : cellBox(x0, y0, x1, y1, w, h);
}

/** The separate pieces of art on a raster, as boxes that never overlap: two
 * that did would lay a translucent shadow down twice. */
function paintedBoxes(img: HTMLCanvasElement): Box[] {
  const { cols, rows, on } = paintedCells(img, img.width, img.height);
  const boxes: Box[] = [];
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue;
    let x0 = cols;
    let y0 = rows;
    let x1 = 0;
    let y1 = 0;
    // flood the piece, putting its cells out on the way
    const todo = [i];
    for (let k = todo.pop(); k !== undefined; k = todo.pop()) {
      if (!on[k]) continue;
      on[k] = false;
      const x = k % cols;
      const y = Math.floor(k / cols);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      if (x > 0) todo.push(k - 1);
      if (x < cols - 1) todo.push(k + 1);
      if (y > 0) todo.push(k - cols);
      if (y < rows - 1) todo.push(k + cols);
    }
    let box = cellBox(x0, y0, x1, y1, img.width, img.height);
    for (let j = 0; j < boxes.length; j++) {
      const b = boxes[j];
      if (b.x >= box.x + box.w || box.x >= b.x + b.w || b.y >= box.y + box.h || box.y >= b.y + b.h) continue;
      const x = Math.min(b.x, box.x);
      const y = Math.min(b.y, box.y);
      box = { x, y, w: Math.max(b.x + b.w, box.x + box.w) - x, h: Math.max(b.y + b.h, box.y + box.h) - y };
      boxes.splice(j, 1);
      j = -1; // it has grown: look at the rest again
    }
    boxes.push(box);
  }
  return boxes;
}
