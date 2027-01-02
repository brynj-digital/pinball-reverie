import type { Camera } from "../core/Camera";
import { BALL_RADIUS, type PartDef } from "../table/geometry";
import type {
  EffectKind,
  ElementsSnapshot,
  PartSnapshot,
  Renderer,
  TableRenderData,
  WorldSnapshot,
} from "./Renderer";

import {
  bakeField,
  bakeFixtures,
  buildSprites,
  DARK,
  darkPool,
  drawSprite,
  layTwice,
  opaqueBounds,
  partPalette,
  type PartSprites,
  type Sprite,
} from "./paint2d";
import { isParkedBlade } from "./shape";
import { loadBackglassBitmap, loadSvgBitmap, splitElevatedOverlay, splitParts } from "./svgImage";

/** A full-table raster, or the part of one that carries any art. */
interface Layer {
  bmp: HTMLCanvasElement;
  /** Offset of the bitmap within the full table raster (px). */
  x: number;
  y: number;
  /** Raster px per metre. */
  scale: number;
}

/** A moving part's picture: `w` × `h` px cover its box. The bitmap is twice
 * that along any way the part has been seen to scroll. */
interface PartArt {
  bmp: HTMLCanvasElement;
  w: number;
  h: number;
}

/** `v` wrapped into 0 to `n`, in whole steps. */
function wrap(v: number, n: number): number {
  return ((Math.round(v) % n) + n) % n;
}

/** Break a "a · b · c" line into lines of at most `chars` characters. With no
 * room beside the table (portrait) it stays one line, as on a small window. */
function wrapParts(text: string, chars: number): string[] {
  if (chars < 24 || text.length <= chars) return [text];
  const lines: string[] = [];
  for (const part of text.split(" · ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + 3 + part.length <= chars) {
      lines[lines.length - 1] = `${last} · ${part}`;
    } else lines.push(part);
  }
  return lines;
}

/**
 * The default renderer: plain Canvas 2D. Reads a WorldSnapshot; never
 * touches the physics world (plan §2 decoupling rule).
 *
 * All the detail is painted once per display scale (`paint2d.ts`) into
 * bitmaps; a frame only blits them. Per-frame code must not draw SVG images,
 * build gradients or fill art paths.
 */
export class Renderer2D implements Renderer {
  private ctx: CanvasRenderingContext2D;
  private table!: TableRenderData;
  private field?: Layer; // playfield art + every immovable part
  private parts?: PartSprites; // parts that move or light
  private partsScale = 0;
  private artPendingScale = 0;
  private artBuild = 0; // newest build started; older ones are dropped
  /** Elevated-rail art (M10), stripped from the base raster and drawn as a
   * SEMI-TRANSPARENT overlay — over the ball on the main field (it shows
   * through the ramp plastic), under the ball on the raised layer. Without
   * the split, a ball passing UNDER the wireform reads as riding it. */
  private baseSvgText?: string;
  private overlaySvgText?: string;
  private overlay?: Layer;
  /** Moving parts (`art-part-<id>`), in the order of TableRenderData.parts. */
  private partSvgTexts: string[] = [];
  private partArt: (PartArt | undefined)[] = [];
  /** Bumpers, slings, lenses and shadows, when they must lie over moving art
   * instead of being baked into the field. */
  private fixtures: Sprite[] = [];
  private darkPool?: HTMLCanvasElement;
  private ballArt?: HTMLCanvasElement;
  private backglass?: HTMLCanvasElement;
  private backglassPx = 0; // width it was last painted for (device px)
  /** Table colours for the painted parts (STYLE-GUIDE §7). */
  private palette = partPalette();
  /** Recent ball positions for the speed-scaled motion trail. */
  private trail: { x: number; y: number }[] = [];
  private lastCharge = 0;
  private strikeAt = -Infinity; // performance.now()/1000 of the last release
  private lastOx = 0; // table centering offset (device px), for panel layout
  private hudCharW = 0; // one monospace HUD character (css px)
  private hintLines = 0; // key hint lines at the bottom left, kept clear of the backglass
  private lastTop = 0; // device px reserved above the table (portrait DMD strip)
  private portrait = false; // portrait layout: DMD strip on top, no side panel
  // frame-time diagnostics for the HUD (worst frame + slow count, trailing 2s)
  private frameTimes: number[] = [];
  private lastFrameAt = 0;

  constructor(private canvas: HTMLCanvasElement) {
    // alpha:false — the frame is fully painted every time, so an opaque
    // canvas lets the compositor skip blending it with the page
    this.ctx = canvas.getContext("2d", { alpha: false })!;
  }

  init(table: TableRenderData): void {
    this.table = table;
    this.palette = partPalette(table.theme);
    const cut = table.artSvgText && table.parts ? splitParts(table.artSvgText, table.parts) : undefined;
    this.partSvgTexts = cut?.arts ?? [];
    const art = cut?.base ?? table.artSvgText;
    const split = art ? splitElevatedOverlay(art) : undefined;
    this.baseSvgText = split?.base ?? art;
    this.overlaySvgText = split?.overlay;
    if (table.ballSvgText) {
      // one-time: 128 px is plenty for a ball that renders at ~40–90 px
      loadSvgBitmap(table.ballSvgText, 128, 128, (bmp) => (this.ballArt = bmp), "ball");
    }
  }

  /** Fetch and paint the backglass `px` wide, again if the panel outgrows it. */
  private ensureBackglass(px: number): void {
    if (!this.table.loadBackglass) return;
    if (Math.abs(px - this.backglassPx) / px < 0.15) return;
    this.backglassPx = px;
    loadBackglassBitmap(this.table.loadBackglass, px, Math.round(px * 1.2), (bmp) => {
      if (px === this.backglassPx) this.backglass = bmp;
    });
  }

  /**
   * (Re)build the bitmaps at the current display scale. SVG images rasterize
   * at their intrinsic size, so the master's width/height attrs are rewritten
   * to the target pixel size before loading: that keeps the art vector-crisp
   * at any zoom / DPR. Rebuilds only on a >15% scale change.
   */
  private ensureArt(pxPerMetre: number, el: ElementsSnapshot): void {
    if (!this.parts || Math.abs(pxPerMetre - this.partsScale) / pxPerMetre >= 0.15) {
      this.parts = buildSprites(pxPerMetre, el, this.palette);
      this.partsScale = pxPerMetre;
    }
    if (this.field && Math.abs(pxPerMetre - this.field.scale) / pxPerMetre < 0.15) return;
    // one build at a time while the scale is close to it (window resizes)
    if (Math.abs(pxPerMetre - this.artPendingScale) / pxPerMetre < 0.15) return;
    this.artPendingScale = pxPerMetre;
    const build = ++this.artBuild;
    const w = Math.ceil(this.table.width * pxPerMetre);
    const h = Math.ceil(this.table.height * pxPerMetre);
    const finish = (bmp: HTMLCanvasElement): void => {
      if (build !== this.artBuild) return;
      // a part that lies on the floor slides about under everything standing
      // on it, so those cannot be painted onto the floor itself
      if (this.table.parts?.some((p) => !p.over)) {
        this.fixtures = bakeFixtures(w, h, pxPerMetre, el, this.palette);
      } else {
        bakeField(bmp.getContext("2d")!, pxPerMetre, el, this.palette);
      }
      this.field = { bmp, x: 0, y: 0, scale: pxPerMetre };
      this.artPendingScale = 0;
    };
    // no art (dev tables), or art that failed to load: the parts still need a
    // field to sit on. The failed scale is not retried; a resize is.
    const plain = (): void => {
      const bmp = document.createElement("canvas");
      bmp.width = w;
      bmp.height = h;
      const g = bmp.getContext("2d")!;
      g.fillStyle = "#1b1e2c";
      g.fillRect(0, 0, w, h);
      finish(bmp);
    };
    if (!this.baseSvgText) {
      plain();
      return;
    }
    loadSvgBitmap(this.baseSvgText, w, h, finish, "playfield", plain);
    this.partSvgTexts.forEach((svg, i) => {
      const def = this.table.parts![i];
      // whole pixels, and exactly the box: a scrolling picture has to wrap
      const pw = Math.max(1, Math.round(def.w * pxPerMetre));
      const ph = Math.max(1, Math.round(def.h * pxPerMetre));
      const done = (bmp: HTMLCanvasElement): void => {
        if (build === this.artBuild) this.partArt[i] = { bmp, w: pw, h: ph };
      };
      loadSvgBitmap(svg, pw, ph, done, `art-part-${def.id}`);
    });
    if (this.overlaySvgText) {
      loadSvgBitmap(
        this.overlaySvgText,
        w,
        h,
        (full) => {
          if (build !== this.artBuild) return;
          const box = opaqueBounds(full, w, h);
          if (!box) return;
          const bmp = document.createElement("canvas");
          bmp.width = box.w;
          bmp.height = box.h;
          bmp.getContext("2d")!.drawImage(full, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
          this.overlay = { bmp, x: box.x, y: box.y, scale: pxPerMetre };
        },
        "overlay",
      );
    }
  }

  private dprEff = 1; // native DPR × renderScale, shared with HUD/panel layout

  /** Css px reserved above the table in portrait: a full-width 4:1 DMD strip
   * plus inset padding above and below (style guide §8). 0 in landscape. */
  private topStripCss(cssW: number, cssH: number): number {
    const inset = 12;
    return cssW < cssH ? (cssW - inset * 2) / 4 + inset * 2 : 0;
  }

  effectiveViewH(baseViewH: number): number {
    const cssW = this.canvas.clientWidth;
    const cssH = this.canvas.clientHeight;
    if (!cssW || !cssH || !this.table) return baseViewH;
    const availH = cssH - this.topStripCss(cssW, cssH);
    // Metres visible when width binds the scale; ≤ baseViewH whenever height
    // binds, so the max() only acts on narrow (width-bound) screens.
    const widthBound = availH * (this.table.width / cssW);
    return Math.min(this.table.height, Math.max(baseViewH, widthBound));
  }

  drawFrame(snap: WorldSnapshot, camera: Camera): void {
    const { ctx, canvas } = this;
    const dpr = (window.devicePixelRatio || 1) * (snap.renderScale || 1);
    this.dprEff = dpr;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    // Portrait (taller than wide): reserve a full-width 4:1 DMD strip on top,
    // table below — the classic layout the touch scheme is built around (style
    // guide §8). Landscape keeps the side-panel DMD in the left void.
    this.portrait = w < h;
    this.lastTop = Math.round(
      this.topStripCss(canvas.clientWidth, canvas.clientHeight) * dpr,
    );
    const topPx = this.lastTop;
    const availH = h - topPx;

    // world transform: metres → pixels, camera scroll + shake, table centred.
    // Clamp scale so the table fits BOTH axes — height binds in landscape,
    // width binds on a narrow portrait phone. Game sizes camera.viewH via
    // effectiveViewH(), so the window normally fills availH exactly; vertical
    // centring only acts when the whole table fits (viewH capped at tableH).
    const s = Math.min(availH / camera.viewH, w / this.table.width);
    const ox = (w - s * this.table.width) / 2;
    // Portrait pins the table flush under the DMD strip — any surplus (whole
    // table fits) becomes void below the drain, never a gap between the DMD
    // and the table top. Landscape centres in the side-panel layout as before.
    const oy = this.portrait ? topPx : topPx + (availH - s * camera.viewH) / 2;
    this.lastOx = ox;

    // Background void fill. Landscape only needs the two side margins (the art
    // column is opaque); portrait/letterboxed layouts get a full fill so the
    // top strip and any vertical margin read as void.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0c0d14";
    if (topPx > 0 || oy > 0.5) {
      ctx.fillRect(0, 0, w, h);
    } else if (ox > 0) {
      ctx.fillRect(0, 0, Math.ceil(ox), h);
      ctx.fillRect(Math.floor(ox + s * this.table.width), 0, Math.ceil(ox) + 1, h);
    }

    ctx.setTransform(s, 0, 0, s, ox + camera.shakeX * s, oy - (camera.y + camera.shakeY) * s);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Playfield art — draw only the visible slice (the table is ~1.9 screens
    // tall; blitting all of it rasterized ~45% wasted pixels every frame).
    this.ensureArt(s, snap.elements); // s is device px per metre (canvas is DPR-sized)
    if (this.field) {
      this.drawLayer(this.field, camera);
    } else {
      ctx.fillStyle = "#1b1e2c";
      ctx.fillRect(0, 0, this.table.width, this.table.height);
    }
    // moving art on the floor goes between the painted floor and everything
    // that stands on it, shadows and unlit lamps included: sand or water
    // rising round a bumper has to run under the bumper
    this.drawParts(snap, undefined);
    for (const f of this.fixtures) drawSprite(ctx, f, 0, 0);

    const dark = Math.min(1, snap.darkness ?? 0);
    this.drawElements(snap);
    // all element/lamp halos in one additive batch; on a dark table they wait
    // until the dark is down, because it does not dim a light
    if (dark <= 0) this.flushGlows();
    this.drawEffects();
    this.drawPlunger(snap.plungerCharge);

    // flippers: shadow first, offset in table space so it stays put as the
    // bat turns, then the painted bat
    this.drawBats(snap, "flipperShadow", 0.004, 0.0075);
    this.drawBats(snap, "flipper", 0, 0);

    // motion trail: additive ghosts, fading in above ~0.6 m/s
    const b = snap.ball;
    const speed = Math.hypot(b.vx, b.vy);
    const last = this.trail[this.trail.length - 1];
    if (last && Math.hypot(b.x - last.x, b.y - last.y) > 0.15) this.trail.length = 0; // teleport
    this.trail.push({ x: b.x, y: b.y });
    if (this.trail.length > 9) this.trail.shift();
    const trailAlpha = Math.min(0.5, Math.max(0, (speed - 0.6) / 2.5));
    if (trailAlpha > 0.02) {
      for (let i = 0; i < this.trail.length - 1; i++) {
        const f = (i + 1) / this.trail.length;
        this.drawGlow(
          this.trail[i].x,
          this.trail[i].y,
          BALL_RADIUS * (0.4 + 0.6 * f),
          "215, 224, 240",
          trailAlpha * f * f,
        );
      }
    }
    if (dark <= 0) this.flushGlows(); // trail ghosts, one additive batch under the ball

    // Compositing vs the translucent elevated rails (M10): ground/subway
    // balls go UNDER the overlay (visible through the ramp plastic),
    // elevated balls ride crisp on top. M12 multiball: every live ball
    // sorts into the same two passes.
    const balls = [b, ...snap.extraBalls];
    for (const eb of balls) if (eb.layer <= 0) this.drawOneBall(eb);
    if (this.overlay) this.drawLayer(this.overlay, camera);
    this.drawParts(snap, "ramp");
    for (const eb of balls) if (eb.layer === 1) this.drawOneBall(eb);
    this.drawParts(snap, true);
    if (dark > 0) {
      this.drawDark(snap, dark, ox + (b.x + camera.shakeX) * s, oy + (b.y - camera.y - camera.shakeY) * s, s);
    }

    if (snap.debugShapes) this.drawDebug(snap);

    this.drawHud(snap, h, dpr);
  }

  /** Every bat, offset in table space. One that points the other way round its
   * pivot is turned over, which keeps its bright edge towards the key light. */
  private drawBats(snap: WorldSnapshot, sprite: "flipper" | "flipperShadow", dx: number, dy: number): void {
    const { ctx } = this;
    for (const f of snap.flippers) {
      ctx.save();
      ctx.translate(f.x + dx, f.y + dy);
      ctx.rotate(f.angle);
      if (Math.cos(f.angle) < 0) ctx.scale(1, -1);
      drawSprite(ctx, this.parts![sprite][f.side], 0, 0);
      ctx.restore();
    }
  }

  /** The moving parts at one depth (PartDef.over). */
  private drawParts(snap: WorldSnapshot, over: PartDef["over"]): void {
    if (!snap.parts) return;
    for (let i = 0; i < snap.parts.length; i++) {
      const def = this.table.parts![i];
      if ((def.over || undefined) === over) this.drawPart(def, snap.parts[i], i);
    }
  }

  /** One moving part: one blit, of the piece of its picture that shows. */
  private drawPart(def: PartDef, st: PartSnapshot, i: number): void {
    const { ctx } = this;
    const art = this.partArt[i];
    if (!art || st.alpha <= 0.01) return;
    const rows = Math.round(art.h * Math.min(1, Math.abs(st.level)));
    if (rows === 0) return;
    const top = st.level < 0 ? 0 : art.h - rows;
    const sx = wrap((-st.scrollX / def.w) * art.w, art.w);
    const sy = wrap((-st.scrollY / def.h) * art.h, art.h);
    const across = sx > 0 && art.bmp.width === art.w;
    const down = sy > 0 && art.bmp.height === art.h;
    if (across || down) {
      // the first time it moves this way, never again at this scale
      art.bmp = layTwice(art.bmp, art.w, art.h, across || art.bmp.width > art.w, down || art.bmp.height > art.h);
    }
    ctx.save();
    ctx.globalAlpha = Math.min(1, st.alpha);
    ctx.translate(def.x + def.w / 2 + st.dx, def.y + def.h / 2 + st.dy);
    if (st.angle !== 0) ctx.rotate(st.angle);
    ctx.drawImage(
      art.bmp, sx, sy + top, art.w, rows,
      -def.w / 2, (top / art.h - 0.5) * def.h, def.w, (rows / art.h) * def.h,
    );
    ctx.restore();
  }

  /**
   * Darkness (STYLE-GUIDE §7): a veil over the finished table with a pool of
   * light cut out of it round the ball, at (px, py) in device pixels. One
   * picture and four plain fills, on whole pixels so that no seam shows
   * between them. Then whatever must not be lost in the dark goes back on top.
   */
  private drawDark(snap: WorldSnapshot, dark: number, px: number, py: number, s: number): void {
    const { ctx } = this;
    const { width: w, height: h } = this.canvas;
    this.darkPool ??= darkPool();
    const r = Math.round(DARK.reach * s);
    const x0 = Math.round(px) - r;
    const y0 = Math.round(py) - r;
    const x1 = x0 + 2 * r;
    const y1 = y0 + 2 * r;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.table.width, this.table.height); // not the void beside it
    ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // a side that lies off the canvas comes out as a rectangle off the canvas
    ctx.globalAlpha = dark * DARK.veil;
    ctx.fillStyle = `rgb(${DARK.ink})`;
    ctx.fillRect(0, 0, w, y0);
    ctx.fillRect(0, y1, w, h - y1);
    ctx.fillRect(0, y0, x0, y1 - y0);
    ctx.fillRect(x1, y0, w - x1, y1 - y0);
    ctx.drawImage(this.darkPool, x0, y0, x1 - x0, y1 - y0);
    ctx.restore();

    // the bats show dimly wherever the ball is
    ctx.globalAlpha = 0.35 * dark;
    this.drawBats(snap, "flipper", 0, 0);
    ctx.globalAlpha = 1;
    // every other ball carries a light of its own, lit lamps burn through
    for (const eb of snap.extraBalls) this.drawGlow(eb.x, eb.y, BALL_RADIUS * 2.4, "215, 224, 240", dark * eb.alpha);
    this.flushGlows();
  }

  /**
   * One ball — stainless SVG art, procedural gradient until it loads.
   * Height (M10/M11): raised rails scale the ball up with a drop shadow;
   * subway transit dims and shrinks it (rolling in a sunken gutter).
   */
  private drawOneBall(b: {
    x: number;
    y: number;
    angle: number;
    alpha: number;
    h: number;
    layer: number;
  }): void {
    const { ctx } = this;
    const br = BALL_RADIUS * (1 + Math.max(0, b.h) * 8 + Math.min(0, b.h) * 4);
    ctx.save();
    ctx.globalAlpha = b.alpha * (b.layer === -1 ? 0.55 : 1);
    if (b.layer !== -1 && this.parts) {
      // contact shadow away from the key light; height slides it out and down
      const lift = Math.max(0, b.h);
      drawSprite(ctx, this.parts.ballShadow, b.x + 0.0035 + lift * 0.5, b.y + 0.006 + lift * 0.7);
    }
    if (this.ballArt) {
      ctx.drawImage(this.ballArt, b.x - br, b.y - br, br * 2, br * 2);
      // rolling cue: faint reflection smudges that rotate with the ball's spin
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.strokeStyle = "rgba(35, 38, 47, 0.22)";
      ctx.lineWidth = br * 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, br * 0.58, -0.35, 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, br * 0.58, Math.PI - 0.35, Math.PI + 0.35);
      ctx.stroke();
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(
        b.x - br * 0.35,
        b.y - br * 0.35,
        br * 0.15,
        b.x,
        b.y,
        br,
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#aeb6c8");
      grad.addColorStop(1, "#565d6e");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore(); // ball alpha
  }

  /**
   * Blit the visible slice of a table layer. Quantize the slice to WHOLE
   * source pixels and derive the destination from them: browsers snap
   * drawImage source rects to texels, so a fractionally-moving source
   * judders against the smooth transform. With integer source + matching
   * dest the mapping is constant and all scroll motion comes from the
   * transform — as smooth as a full blit.
   */
  private drawLayer(l: Layer, camera: Camera): void {
    const pad = 0.03 + Math.abs(camera.shakeY); // slack for shake + rounding
    const { bmp, scale } = l;
    const top = Math.max(0, Math.floor((camera.y - pad) * scale) - l.y);
    const end = Math.min(bmp.height, Math.ceil((camera.y + camera.viewH + pad) * scale) + 2 - l.y);
    if (end <= top) return;
    const sh = end - top;
    this.ctx.drawImage(
      bmp, 0, top, bmp.width, sh,
      l.x / scale, (l.y + top) / scale, bmp.width / scale, sh / scale,
    );
  }

  private effects: { kind: EffectKind; x: number; y: number; born: number }[] = [];

  spawnEffect(kind: EffectKind, x: number, y: number): void {
    this.effects.push({ kind, x, y, born: performance.now() / 1000 });
    if (this.effects.length > 24) this.effects.shift();
  }

  /** Pooled expanding-ring effects, additive, per §5d. */
  private drawEffects(): void {
    if (this.effects.length === 0) return;
    const { ctx } = this;
    const now = performance.now() / 1000;
    const COLORS: Record<EffectKind, string> = {
      flash: "#52e0e8",
      launch: "#f4d27a",
      drain: "#8c6bff",
    };
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    this.effects = this.effects.filter((e) => {
      const f = (now - e.born) / 0.35;
      if (f >= 1) return false;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 0.012 + f * 0.045, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS[e.kind];
      ctx.globalAlpha = 0.7 * (1 - f);
      ctx.lineWidth = 0.005 * (1 - f) + 0.001;
      ctx.stroke();
      return true;
    });
    ctx.restore();
  }

  /**
   * Composite the DMD. Portrait (style guide §8): a full-width 4:1 strip
   * across the reserved top, no backglass (no room). Landscape (plan §4.5):
   * the void left of the table if it's wide enough, else a compact strip under
   * the fps readout, with backglass below. Steel bezel + chrome top rim.
   */
  private drawDmdPanel(dmd: HTMLCanvasElement, fitDmd: WorldSnapshot["fitDmd"]): void {
    const { ctx } = this;
    const dpr = this.dprEff;
    const inset = 12;
    const wide = this.lastOx / dpr >= 240; // landscape void wide enough for a big panel
    let w: number, x: number, y: number;
    if (this.portrait) {
      // full-width strip across the top, matching the reserved lastTop band
      w = this.canvas.clientWidth - inset * 2;
      x = inset;
      y = inset;
    } else if (wide) {
      const margin = this.lastOx / dpr;
      w = Math.min(margin - 32, 560);
      x = (margin - w) / 2;
      y = 28;
    } else {
      // narrow window: compact strip under the fps readout
      w = 264;
      x = 10;
      y = 30;
    }
    const h = w / 4;
    ctx.fillStyle = "#2c3352";
    ctx.strokeStyle = "#07080d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#aeb6c8";
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 8);
    ctx.lineTo(x + w + 4, y - 8);
    ctx.stroke();
    // on whole device pixels, where a canvas of the right size is a plain copy
    const pw = Math.round(w * dpr);
    fitDmd?.(pw);
    ctx.drawImage(dmd, Math.round(x * dpr) / dpr, Math.round(y * dpr) / dpr, pw / dpr, Math.round(pw / 4) / dpr);

    // backglass art below the DMD when the panel is wide enough (§4.5); no room
    // for it in the portrait top strip
    if (!this.portrait && wide) {
      const by = y + h + 22;
      const avail = this.canvas.height / dpr - by - 14 - this.hintLines * 16;
      const scale = Math.min(1, avail / (w * 1.2));
      if (scale > 0.4) {
        this.ensureBackglass(Math.round(w * scale * dpr));
        if (this.backglass) ctx.drawImage(this.backglass, x, by, w * scale, w * scale * 1.2);
      }
    }
  }

  /**
   * The plunger assembly under the saddle: chrome rod + tip plate, a coil
   * spring that squashes as the charge pulls the rod down, and a brass base.
   * On release the tip snaps up with a brief overshoot past its rest.
   */
  private drawPlunger(charge: number): void {
    const { ctx } = this;
    const now = performance.now() / 1000;
    if (this.lastCharge > 0.1 && charge === 0) this.strikeAt = now;
    this.lastCharge = charge;

    const PLUNGER = this.table.plunger;
    const strikePhase = (now - this.strikeAt) / 0.14;
    const overshoot =
      strikePhase >= 0 && strikePhase < 1 ? Math.sin(Math.PI * strikePhase) * 0.007 : 0;
    const tipY = PLUNGER.tipRestY + PLUNGER.pull * charge - overshoot;
    const x = PLUNGER.x;

    // coil spring between rod bottom and base plate
    const springTop = tipY + 0.013;
    const springBot = PLUNGER.baseY;
    const coils = 6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const [w, color] of [
      [0.0045, "#07080d"],
      [0.0024, "#7f8fc9"],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, springTop);
      for (let i = 0; i < coils; i++) {
        const t0 = springTop + ((i + 0.5) * (springBot - springTop)) / coils;
        ctx.lineTo(x + (i % 2 === 0 ? 0.011 : -0.011), t0);
      }
      ctx.lineTo(x, springBot);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    }

    // rod + tip plate
    ctx.fillStyle = "#aeb6c8";
    ctx.strokeStyle = "#07080d";
    ctx.lineWidth = 0.0015;
    ctx.beginPath();
    ctx.rect(x - 0.004, tipY, 0.008, 0.014);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x - 0.009, tipY - 0.005, 0.018, 0.005, 0.0015);
    ctx.fillStyle = "#d7dce8";
    ctx.fill();
    ctx.stroke();

    // base plate
    ctx.beginPath();
    ctx.roundRect(x - 0.011, springBot, 0.022, 0.006, 0.0015);
    ctx.fillStyle = "#e0b64e";
    ctx.fill();
    ctx.stroke();
  }

  private glowSprites = new Map<string, HTMLCanvasElement>();
  private glowQueue: { sprite: HTMLCanvasElement; x: number; y: number; r: number; a: number }[] =
    [];

  /**
   * Additive radial halo (style guide §7: lamps glow additively). The
   * gradient is baked once per color into a small sprite. Calls QUEUE the
   * draw; flushGlows() paints the batch under a single composite-mode
   * switch — per-glow save/restore + 'lighter' toggles were breaking GPU
   * batching, the measured cause of rally frame drops. Additive blending is
   * commutative, so batch order within a flush doesn't change the output.
   */
  private drawGlow(x: number, y: number, radius: number, rgb: string, alpha: number): void {
    if (alpha <= 0.01) return;
    let sprite = this.glowSprites.get(rgb);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const g = sprite.getContext("2d")!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${rgb}, 0.55)`);
      grad.addColorStop(0.4, `rgba(${rgb}, 0.25)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      this.glowSprites.set(rgb, sprite);
    }
    this.glowQueue.push({ sprite, x, y, r: radius, a: alpha });
  }

  private flushGlows(): void {
    if (this.glowQueue.length === 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const g of this.glowQueue) {
      ctx.globalAlpha = g.a;
      ctx.drawImage(g.sprite, g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
    }
    ctx.restore();
    this.glowQueue.length = 0;
  }

  /** The parts that move or light; everything else is baked into the field. */
  private drawElements(snap: WorldSnapshot): void {
    const { ctx } = this;
    const el = snap.elements;
    const parts = this.parts!;
    const { accentRgb, bumperRgb } = this.palette;

    // insert lamps: the unlit plastic is baked; lit = the hot lens + a halo
    const lens = (x: number, y: number, rgb: string, lit: number): void => {
      if (lit <= 0.01) return;
      const s = parts.lens.get(rgb);
      if (s) {
        ctx.globalAlpha = Math.min(1, 0.4 + 0.6 * lit);
        drawSprite(ctx, s, x, y);
      }
      this.drawGlow(x, y, 0.032, rgb, lit);
    };
    for (const r of el.rollovers) lens(r.x, r.y, accentRgb, r.lit);
    for (const l of el.lamps) {
      // a lamp under a magnet's brass cap is only its halo
      const capped = el.magnets.some((m) => Math.hypot(m.x - l.x, m.y - l.y) < 0.005);
      if (capped) this.drawGlow(l.x, l.y, 0.032, l.rgb, l.lit);
      else lens(l.x, l.y, l.rgb, l.lit);
    }
    ctx.globalAlpha = 1;

    // spinner: the blade's projected thickness fakes rotation about the
    // axle; tilt lays the bar across a diagonal lane (Night Mail's channel)
    const sp = el.spinner;
    this.drawGlow(sp.x, sp.y, 0.045, "244, 210, 122", sp.spin * 0.9);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.tilt ?? 0);
    ctx.scale(1, Math.max(0.2, Math.abs(Math.cos(sp.angle))));
    drawSprite(ctx, parts.spinner, 0, 0);
    ctx.restore();

    // what belongs to scenery is not baked: it comes and goes with its set
    this.drawBodies(el.slings, parts.slingBody, snap);
    this.drawBodies(el.bumpers, parts.bumperBody, snap);

    // slingshots: a kick lights the whole plastic from underneath
    el.slings.forEach((s, i) => {
      if (s.flash <= 0.01) return;
      const lit = parts.slingLit[i];
      ctx.globalAlpha = s.flash;
      drawSprite(ctx, lit, 0, 0);
      this.drawGlow(lit.x + lit.w / 2, lit.y + lit.h / 2, 0.1, accentRgb, s.flash);
    });

    // pop bumpers: a hit lights the cap and throws a pool on the field
    el.bumpers.forEach((b, i) => {
      if (b.flash <= 0.01) return;
      ctx.globalAlpha = b.flash;
      drawSprite(ctx, parts.bumperLit[i], b.x, b.y);
      this.drawGlow(b.x, b.y, b.r * 3.6, bumperRgb, b.flash);
      this.drawGlow(b.x, b.y, b.r * 2, "255, 255, 255", 0.5 * b.flash);
    });
    ctx.globalAlpha = 1;

    // drop targets: standing ones only; the empty slot is baked
    el.targets.forEach((t, i) => {
      if (t.up) drawSprite(ctx, parts.targetUp[i], t.x, t.y);
    });

    // M12 diverters — the SOLID blade drawn as a steel gate over the art
    // (the art carries the housing; the moving blade must track physics)
    for (const dv of el.diverters) {
      if (isParkedBlade(dv.pts)) continue;
      ctx.beginPath();
      dv.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.lineCap = "round";
      ctx.lineWidth = 0.009;
      ctx.strokeStyle = "#07080d";
      ctx.stroke();
      ctx.lineWidth = 0.006;
      ctx.strokeStyle = "#7c859b";
      ctx.stroke();
      ctx.lineWidth = 0.002;
      ctx.strokeStyle = "#f4f6fb";
      ctx.stroke();
    }

    // M12 magnets: the brass cap is baked; armed = green, holding = hot
    for (const m of el.magnets) {
      if (m.holding) this.drawGlow(m.x, m.y, 0.05, "255, 255, 255", 0.8);
      else if (m.lit) this.drawGlow(m.x, m.y, 0.036, "57, 255, 20", 0.55);
    }

    // M12 discs: rim ring + rotating spoke marks over the art's own face
    el.discs.forEach((d, i) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      drawSprite(ctx, parts.disc[i], 0, 0);
      ctx.restore();
      if (d.spinning) this.drawGlow(d.x, d.y, d.r * 1.3, "127, 143, 201", 0.25);
    });
  }

  private drawBodies(list: readonly { set?: string }[], bodies: readonly (Sprite | undefined)[], snap: WorldSnapshot): void {
    for (let i = 0; i < list.length; i++) {
      const { set } = list[i];
      const body = bodies[i];
      if (!set || !body) continue;
      const there = snap.scenery?.presence[set] ?? 1;
      if (there <= 0.01) continue;
      this.ctx.globalAlpha = Math.min(1, there);
      drawSprite(this.ctx, body, 0, 0);
    }
    this.ctx.globalAlpha = 1;
  }

  private drawDebug(snap: WorldSnapshot): void {
    const { ctx } = this;
    ctx.lineWidth = 0.0025;
    for (const shape of snap.debugShapes!) {
      // green = field bodies, sky = raised (layer 1), violet = subway (-1),
      // orange = sensors — matches the tokens.css debug family
      ctx.strokeStyle = shape.sensor
        ? "#ff9f43"
        : shape.layer === 1
          ? "#59a7ff"
          : shape.layer === -1
            ? "#b06bff"
            : "#3ddc84";
      ctx.beginPath();
      if (shape.type === "circle") {
        ctx.arc(shape.x, shape.y, shape.r, 0, Math.PI * 2);
      } else {
        shape.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        if (shape.closed) ctx.closePath();
      }
      ctx.stroke();
    }
    // ball velocity vector
    const b = snap.ball;
    ctx.strokeStyle = "#ff5555";
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + b.vx * 0.15, b.y + b.vy * 0.15);
    ctx.stroke();
  }

  private drawHud(snap: WorldSnapshot, h: number, dpr: number): void {
    const { ctx } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ch = h / dpr;

    const now = performance.now();
    if (this.lastFrameAt) {
      this.frameTimes.push(now - this.lastFrameAt);
      if (this.frameTimes.length > 120) this.frameTimes.shift();
    }
    this.lastFrameAt = now;
    const worst = this.frameTimes.length ? Math.max(...this.frameTimes) : 0;
    const slow = this.frameTimes.filter((d) => d > 20).length;

    ctx.font = "12px ui-monospace, monospace";
    ctx.fillStyle = "#8790b3";
    // both stay in the void beside the table rather than run onto it: the
    // hints wrap, the stats (the DMD sits right under them) drop their tail
    this.hudCharW ||= ctx.measureText("M").width;
    const chars = Math.floor((this.lastOx / dpr - 20) / this.hudCharW);
    if (snap.hudStats) {
      const speed = Math.hypot(snap.ball.vx, snap.ball.vy);
      const [line] = wrapParts(
        `${snap.fps.toFixed(0)} fps · worst ${worst.toFixed(0)}ms · ${slow} slow/2s · js ${snap.jsMs.toFixed(1)}ms · ball ${speed.toFixed(2)} m/s`,
        chars,
      );
      ctx.fillText(line, 10, 18);
    }
    this.hintLines = 0;
    if (snap.hudKeys) {
      const lines = wrapParts(
        "Enter — start · Z / Shift — flippers · hold Space — plunger · arrows — nudge · Esc — settings",
        chars,
      );
      this.hintLines = lines.length;
      lines.forEach((line, i) => ctx.fillText(line, 10, ch - 12 - (lines.length - 1 - i) * 16));
    }

    if (snap.dmd) {
      this.drawDmdPanel(snap.dmd, snap.fitDmd);
    } else {
      // pre-DMD fallback: plain score text
      ctx.font = "16px ui-monospace, monospace";
      ctx.fillStyle = "#d7dce8";
      ctx.fillText(`SCORE ${snap.score.toLocaleString("en-US").replace(/,/g, " ")}`, 10, 42);
    }
    // (the plunger charge bar moved out to the DOM `PlungerMeter` — it has to
    // read the same in the 3D renderer, and the old canvas corner sat under
    // the touch plunger zone's thumb)
  }
}
