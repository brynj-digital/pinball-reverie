import { CUT_S, mixCut, type Cut } from "./cuts";
import { DMD_COLS, DMD_ROWS, Dots } from "./Dots";

export { DMD_COLS, DMD_ROWS } from "./Dots";

/**
 * The dot-matrix surface (plan §5b): the grid, shown on its own canvas as
 * glowing amber dots. Renderer-agnostic: the 2D renderer blits the canvas,
 * the 3D one mounts it in the page.
 *
 * A repaint is three draws whatever is lit: the grid as a 128 x 32 picture
 * stretched without smoothing, a baked sheet of glass with round holes over
 * it, and a small blurred copy added as glow. Nothing is painted while the
 * picture stays the same.
 */
const CELL = 12; // px per dot on the master sheet of glass
/** Canvas width until a renderer says how wide its panel is (`fit`). */
const WIDTH = 1024;

/** Amber ramp tokens (design/tokens.css, --dmd-*) at their levels. */
const STOPS: [level: number, r: number, g: number, b: number][] = [
  [0, 0x1a, 0x0e, 0x08], // off
  [4, 0x5a, 0x2a, 0x10], // dim
  [8, 0xb4, 0x5a, 0x18], // mid
  [12, 0xff, 0xa8, 0x2c], // lit
  [14, 0xff, 0xd0, 0x66], // hi
  [15, 0xff, 0xf0, 0xbe], // hot
];
const GLASS = [0x0f, 0x08, 0x05] as const;

/** How much light each level spills: almost none until a dot is well lit. */
const SPILL = Float32Array.from({ length: 16 }, (_, v) => (v / 15) ** 2.2);

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

/**
 * The sheet in front of the dots: clear in the middle of each, glass-dark
 * between them. The soft rim keeps a shrunken panel from showing a moiré.
 */
function bakeGlass(): HTMLCanvasElement {
  const [cell, c] = canvas(CELL, CELL);
  const img = c.createImageData(CELL, CELL);
  for (let y = 0; y < CELL; y++)
    for (let x = 0; x < CELL; x++) {
      const d = Math.sqrt((x + 0.5 - CELL / 2) ** 2 + (y + 0.5 - CELL / 2) ** 2) / CELL;
      const rim = Math.min(1, Math.max(0, (d - 0.3) / 0.2));
      const i = (y * CELL + x) * 4;
      img.data[i] = GLASS[0];
      img.data[i + 1] = GLASS[1];
      img.data[i + 2] = GLASS[2];
      img.data[i + 3] = Math.round(255 * (d * 0.35 + (1 - d * 0.35) * rim * rim * (3 - 2 * rim)));
    }
  c.putImageData(img, 0, 0);
  const [sheet, g] = canvas(DMD_COLS * CELL, DMD_ROWS * CELL);
  for (let x = 0; x < DMD_COLS; x++) g.drawImage(cell, x * CELL, 0);
  for (let h = CELL; h < sheet.height; h *= 2) g.drawImage(sheet, 0, 0, sheet.width, h, 0, h, sheet.width, h);
  return sheet;
}

export class DotMatrix extends Dots {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private small: HTMLCanvasElement;
  private smallCtx: CanvasRenderingContext2D;
  private smallData: ImageData;
  private haze: HTMLCanvasElement;
  private hazeCtx: CanvasRenderingContext2D;
  private hazeData: ImageData;
  /** The glow at twice the grid: smoothing this far and then doubling dots is
   * a third of the work of smoothing all the way up, and looks the same. */
  private soft: HTMLCanvasElement;
  private softCtx: CanvasRenderingContext2D;
  /** The sheet of glass at master size, and cut to the canvas. */
  private master: HTMLCanvasElement;
  private glass: HTMLCanvasElement;
  private ramp = new Uint8Array(16 * 3);
  private light = new Float32Array(DMD_COLS * DMD_ROWS);
  private blurred = new Float32Array(DMD_COLS * DMD_ROWS);

  /** What was last painted; 255 is no level, so the first paint always runs. */
  private painted = new Uint8Array(DMD_COLS * DMD_ROWS).fill(255);

  private cutKind: Cut = "none";
  private cutT = 0;
  private old = new Uint8Array(DMD_COLS * DMD_ROWS);
  private mixed = new Uint8Array(DMD_COLS * DMD_ROWS);

  constructor() {
    super();
    [this.canvas, this.ctx] = canvas(WIDTH, WIDTH / 4);
    [this.small, this.smallCtx] = canvas(DMD_COLS, DMD_ROWS);
    [this.haze, this.hazeCtx] = canvas(DMD_COLS, DMD_ROWS);
    [this.soft, this.softCtx] = canvas(DMD_COLS * 2, DMD_ROWS * 2);
    this.softCtx.globalCompositeOperation = "copy";
    this.smallData = this.smallCtx.createImageData(DMD_COLS, DMD_ROWS);
    this.hazeData = this.hazeCtx.createImageData(DMD_COLS, DMD_ROWS);
    for (let i = 3; i < this.smallData.data.length; i += 4) {
      this.smallData.data[i] = 255;
      this.hazeData.data[i] = 255;
    }
    for (let v = 0; v < 16; v++) {
      const hi = STOPS.find((s) => s[0] >= v)!;
      const lo = [...STOPS].reverse().find((s) => s[0] <= v)!;
      const u = hi[0] === lo[0] ? 0 : (v - lo[0]) / (hi[0] - lo[0]);
      for (let c = 0; c < 3; c++) this.ramp[v * 3 + c] = Math.round(lo[c + 1] + (hi[c + 1] - lo[c + 1]) * u);
    }
    this.master = bakeGlass();
    this.glass = this.cutGlass();
  }

  /**
   * Paint at this width in device pixels from now on, so that whoever shows
   * the canvas can copy it dot for dot instead of scaling it every frame.
   */
  readonly fit = (width: number): void => {
    const w = Math.min(DMD_COLS * CELL, Math.max(DMD_COLS * 2, Math.round(width)));
    if (w === this.canvas.width) return;
    this.canvas.width = w;
    this.canvas.height = Math.round(w / 4);
    this.glass = this.cutGlass();
    this.painted.fill(255);
    this.render();
  };

  /** Halve the master until it is nearly the right size: every browser
   * averages a halving properly, and one big jump leaves a moiré in some. */
  private cutGlass(): HTMLCanvasElement {
    const { width, height } = this.canvas;
    let from = this.master;
    while (from.width >= width * 2) {
      const [half, g] = canvas(from.width / 2, from.height / 2);
      g.drawImage(from, 0, 0, half.width, half.height);
      from = half;
    }
    const [sheet, g] = canvas(width, height);
    g.imageSmoothingQuality = "high";
    g.drawImage(from, 0, 0, width, height);
    return sheet;
  }

  // ─────────────── cuts ───────────────

  /** Hold the picture now showing and cut from it to whatever is drawn next. */
  cut(kind: Cut): void {
    if (kind === "none") return;
    this.old.set(this.cutting ? this.mixed : this.grid);
    this.cutKind = kind;
    this.cutT = 0;
  }

  get cutting(): boolean {
    return this.cutKind !== "none";
  }

  /** Drop a cut halfway: the new picture shows at once. */
  endCut(): void {
    this.cutKind = "none";
  }

  /** Advance a running cut. Call once a frame, after drawing. */
  step(dt: number): void {
    if (!this.cutting) return;
    this.cutT += dt;
    const u = this.cutT / CUT_S[this.cutKind];
    if (u >= 1) this.endCut();
    else mixCut(this.cutKind, u, this.old, this.grid, this.mixed);
  }

  // ─────────────── painting ───────────────

  /** Repaint the canvas if the picture changed since the last call. */
  render(): void {
    const shown = this.cutting ? this.mixed : this.grid;
    const { painted } = this;
    let same = true;
    for (let i = 0; i < shown.length; i++)
      if (shown[i] !== painted[i]) {
        same = false;
        break;
      }
    if (same) return;
    painted.set(shown);

    const { ramp, light, ctx } = this;
    const px = this.smallData.data;
    for (let i = 0, p = 0; i < shown.length; i++, p += 4) {
      const v = shown[i] > 15 ? 15 : shown[i]; // never past the end of the tables
      px[p] = ramp[v * 3];
      px[p + 1] = ramp[v * 3 + 1];
      px[p + 2] = ramp[v * 3 + 2];
      light[i] = SPILL[v];
    }
    this.smallCtx.putImageData(this.smallData, 0, 0);
    this.paintHaze();

    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.small, 0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.glass, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(this.soft, 0, 0, this.canvas.width, this.canvas.height);
  }

  /** The glow: each dot's light spread over its neighbours. */
  private paintHaze(): void {
    const { light, blurred } = this;
    const W = DMD_COLS;
    for (let y = 0; y < DMD_ROWS; y++) {
      const row = y * W;
      for (let x = 0; x < W; x++) {
        const i = row + x;
        blurred[i] =
          light[i] * 0.34 +
          ((x > 0 ? light[i - 1] : 0) + (x < W - 1 ? light[i + 1] : 0)) * 0.22 +
          ((x > 1 ? light[i - 2] : 0) + (x < W - 2 ? light[i + 2] : 0)) * 0.11;
      }
    }
    const px = this.hazeData.data;
    const last = W * (DMD_ROWS - 1);
    for (let i = 0, p = 0; i < blurred.length; i++, p += 4) {
      const v =
        blurred[i] * 0.34 +
        ((i >= W ? blurred[i - W] : 0) + (i < last ? blurred[i + W] : 0)) * 0.22 +
        ((i >= W * 2 ? blurred[i - W * 2] : 0) + (i < last - W ? blurred[i + W * 2] : 0)) * 0.11;
      px[p] = v * 92;
      px[p + 1] = v * 44;
      px[p + 2] = v * 8;
    }
    this.hazeCtx.putImageData(this.hazeData, 0, 0);
    this.softCtx.drawImage(this.haze, 0, 0, this.soft.width, this.soft.height);
  }
}
