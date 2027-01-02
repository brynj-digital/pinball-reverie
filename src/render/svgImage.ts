import type { PartDef } from "../table/geometry";

/**
 * Load SVG text as an image with its intrinsic size forced to w×h px.
 * Shared by both renderers: browsers rasterize SVG images at their intrinsic
 * size, so the master's width/height attrs are rewritten to the target pixel
 * size before loading — that keeps the art vector-crisp at any scale.
 */
export function loadSvgAt(
  svgText: string,
  w: number,
  h: number,
  onload: (img: HTMLImageElement) => void,
  label = "svg",
  onfail?: () => void,
): void {
  // strip any existing root width/height (any order/spacing), then inject
  // ours — a single adjacency-dependent regex silently no-ops on reordered
  // attributes and the art rasterizes blurry at intrinsic size
  const sized = svgText
    .replace(/(<svg[^>]*?)\s+width="[^"]*"/, "$1")
    .replace(/(<svg[^>]*?)\s+height="[^"]*"/, "$1")
    .replace(/<svg/, `<svg width="${w}" height="${h}"`);
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    onload(img);
  };
  img.onerror = () => {
    URL.revokeObjectURL(url); // don't leak the blob URL on failure
    console.error(`${label} SVG image failed to load — using fallback rendering`);
    onfail?.();
  };
  img.src = url;
}

/**
 * `loadSvgAt`, delivered as a bitmap. Drawing an SVG-backed image makes the
 * browser replay the whole vector document on EVERY drawImage (measured at
 * three quarters of a 2D frame), so anything blitted per frame must come
 * through here.
 */
export function loadSvgBitmap(
  svgText: string,
  w: number,
  h: number,
  onload: (bmp: HTMLCanvasElement) => void,
  label = "svg",
  onfail?: () => void,
): void {
  loadSvgAt(
    svgText,
    w,
    h,
    (img) => {
      const bmp = document.createElement("canvas");
      bmp.width = w;
      bmp.height = h;
      bmp.getContext("2d")!.drawImage(img, 0, 0, w, h);
      onload(bmp);
    },
    label,
    onfail,
  );
}

/** Fetch a backglass and paint it at w×h px. A failed fetch leaves the space
 * empty: the table plays the same without it. */
export function loadBackglassBitmap(
  load: () => Promise<string>,
  w: number,
  h: number,
  onload: (bmp: HTMLCanvasElement) => void,
): void {
  load().then(
    (svg) => loadSvgBitmap(svg, w, h, onload, "backglass"),
    (err) => console.error("backglass failed to load", err),
  );
}

/** Where the element with this id starts and ends in an SVG's text. */
function findElement(svgText: string, id: string): [number, number] | undefined {
  const at = svgText.indexOf(` id="${id}"`);
  if (at < 0) return undefined;
  const start = svgText.lastIndexOf("<", at);
  const tag = /^<(\w+)/.exec(svgText.slice(start, at))?.[1];
  if (!tag) return undefined;
  const re = new RegExp(`<${tag}\\b[^>]*>|</${tag}>`, "g");
  re.lastIndex = start;
  let depth = 0;
  for (let m = re.exec(svgText); m; m = re.exec(svgText)) {
    if (m[0].startsWith("</")) depth--;
    else if (!m[0].endsWith("/>")) depth++;
    if (depth === 0) return [start, m.index + m[0].length];
  }
  return undefined;
}

/** An SVG's text without the named elements (absent ids are ignored). */
export function dropElements(svgText: string, ids: readonly string[]): string {
  return ids.reduce((svg, id) => {
    const at = findElement(svg, id);
    return at ? svg.slice(0, at[0]) + svg.slice(at[1]) : svg;
  }, svgText);
}

/** Which scenery set each element of a playfield belongs to (`data-set`), by
 * id. What is not in here always stands. */
export function scenerySets(svgText: string): Map<string, string> {
  const sets = new Map<string, string>();
  for (const [tag, set] of svgText.matchAll(/<[^>]*\sdata-set="([^"]*)"[^>]*>/g)) {
    const id = /\sid="([^"]*)"/.exec(tag)?.[1];
    if (id) sets.set(id, set);
  }
  return sets;
}

/** One element of an SVG as a transparent document of its own, with the
 * <defs> its gradients and <use> hrefs need. */
function standalone(svgText: string, at: [number, number]): string {
  const defs = (svgText.match(/<defs>[\s\S]*?<\/defs>/g) ?? []).join("");
  const open = svgText.match(/<svg\b[^>]*>/)?.[0] ?? '<svg xmlns="http://www.w3.org/2000/svg">';
  return `${open}${defs}${svgText.slice(at[0], at[1])}</svg>`;
}

/**
 * Split a playfield SVG at its `art-rails-elevated` group (M10): the group
 * becomes a standalone transparent overlay document, and the base document
 * has it removed — the renderer composites the overlay over/under the ball
 * by layer. Tables without elevated walls return undefined. String surgery,
 * like the collision parser — no DOMParser, same text in every renderer.
 */
export function splitElevatedOverlay(svgText: string): { base: string; overlay: string } | undefined {
  const at = findElement(svgText, "art-rails-elevated");
  if (!at) return undefined;
  return {
    base: svgText.slice(0, at[0]) + svgText.slice(at[1]),
    overlay: standalone(svgText, at),
  };
}

/**
 * Take the moving parts (`art-part-<id>` groups) out of a playfield SVG: the
 * text without them, and each as a document framed on the part's own box, so
 * rasterising one paints that box and nothing else.
 */
export function splitParts(
  svgText: string,
  parts: readonly PartDef[],
): { base: string; arts: string[] } {
  // a note that happens to mention a tag must not upset the count of them
  const svg = svgText.replace(/<!--[\s\S]*?-->/g, "");
  const ids = parts.map((p) => `art-part-${p.id}`);
  const arts = parts.map((p, i) => {
    const at = findElement(svg, ids[i]);
    if (!at) return "";
    const box = [p.x, p.y, p.w, p.h].map((m) => +(m * 1000).toFixed(3)).join(" ");
    return standalone(svg, at)
      .replace(/(<svg[^>]*?)\s+viewBox="[^"]*"/, "$1")
      .replace(/<svg/, `<svg viewBox="${box}" preserveAspectRatio="none"`);
  });
  return { base: dropElements(svg, ids), arts };
}
