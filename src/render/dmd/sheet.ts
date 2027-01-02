import { CLEAR, type Sprite } from "./Dots";

/**
 * Sprite sheets: one editable SVG per table, `design/dmd-scenes/<table>.svg`,
 * read once at load and never drawn live (plan §5c).
 *
 * One unit is one dot. A sprite is a top-level group:
 *
 *   <g data-sprite="comet" data-rect="0 64 40 16" data-frames="3"> ... </g>
 *
 * `data-rect` is the first frame's x, y, width and height on the sheet; the
 * other frames sit to its right, touching. Paint in the sixteen greys #000 to
 * #fff: the repeated hex digit IS the level (#888 is level 8). Leave the
 * sheet transparent wherever a sprite is see-through; a dot less than half
 * covered is see-through too. With data-glow="1" the whole rectangle is light
 * instead: nothing is see-through, soft edges fade to 0, and the sprite is
 * drawn with MAX or ADD.
 */
export interface SpriteDef {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  frames: number;
  glow: boolean;
}

/** Find the sprites in a sheet's text. Node-safe: simcheck reads sheets too. */
export function parseSheet(svg: string): SpriteDef[] {
  const defs: SpriteDef[] = [];
  for (const [, attrs] of svg.matchAll(/<g\b([^>]*\sdata-sprite="[^>]*)>/g)) {
    const attr = (key: string): string => new RegExp(`\\sdata-${key}="([^"]*)"`).exec(attrs)?.[1] ?? "";
    const [x, y, w, h] = attr("rect").trim().split(/\s+/).map(Number);
    defs.push({ name: attr("sprite"), x, y, w, h, frames: Number(attr("frames") || 1), glow: attr("glow") === "1" });
  }
  return defs;
}

/** Samples per dot, each way: enough to shade an edge fairly. */
const FINE = 4;
/** Longest stretch of work before the page gets a turn, ms. */
const SLICE_MS = 5;

/** Turn a sheet into sprites, a few at a time so boot never stalls. */
export async function bakeSheet(svg: string): Promise<Map<string, Sprite>> {
  const sprites = new Map<string, Sprite>();
  const defs = parseSheet(svg);
  if (!defs.length) return sprites;
  const sheetW = Math.max(...defs.map((d) => d.x + d.w * d.frames));
  const sheetH = Math.max(...defs.map((d) => d.y + d.h));
  // browsers rasterise an SVG image at its own size, so ask for the fine one
  const img = await loadImage(
    svg.replace(/<svg\b[^>]*>/, (root) =>
      root
        .replace(/\s(?:width|height|viewBox)="[^"]*"/g, "")
        .replace("<svg", `<svg width="${sheetW * FINE}" height="${sheetH * FINE}" viewBox="0 0 ${sheetW} ${sheetH}"`),
    ),
  );
  const cv = document.createElement("canvas");
  let since = performance.now();
  for (const def of defs) {
    cv.width = def.w * def.frames * FINE;
    cv.height = def.h * FINE;
    const ctx = cv.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, -def.x * FINE, -def.y * FINE);
    const { data } = ctx.getImageData(0, 0, cv.width, cv.height);
    sprites.set(def.name, quantise(data, def));
    if (performance.now() - since > SLICE_MS) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      since = performance.now();
    }
  }
  return sprites;
}

function quantise(data: Uint8ClampedArray, def: SpriteDef): Sprite {
  const { w, h, frames, glow } = def;
  const stride = w * frames * FINE;
  const out: Uint8Array[] = [];
  for (let f = 0; f < frames; f++) {
    const dots = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let light = 0;
        let cover = 0;
        for (let sy = 0; sy < FINE; sy++)
          for (let sx = 0; sx < FINE; sx++) {
            const i = ((y * FINE + sy) * stride + (f * w + x) * FINE + sx) * 4;
            const a = data[i + 3] / 255;
            cover += a;
            light += a * (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
          }
        const share = glow ? FINE * FINE : cover;
        dots[y * w + x] = !glow && cover < (FINE * FINE) / 2 ? CLEAR : Math.round(light / share / 17);
      }
    out.push(dots);
  }
  return { w, h, frames: out };
}

function loadImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("sprite sheet would not load"));
    };
    img.src = url;
  });
}
