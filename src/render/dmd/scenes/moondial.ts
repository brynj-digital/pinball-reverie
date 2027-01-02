import type { ScopeState } from "../../../game/moondial";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, MAX, NO_SPRITE, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor, type Dots,
} from "../Dots";
import { award, prize, steelBall, veil } from "../shared";

/**
 * Moondial on the display: the observatory, its moon, and what the telescope
 * finds. Sprites are in design/dmd-scenes/moondial.svg.
 */

const TAU = Math.PI * 2;

// ─────────────── the furniture ───────────────

/** The moon at `phase`: 0 new, 0.5 half, 1 full, lit from the right. */
function moon(d: Dots, art: Shot["art"], cx: number, cy: number, r: number, phase: number, level = 15, dark = 0.1): void {
  const a = Math.PI * (1 - phase);
  d.sphere(cx, cy, r, level, Math.sin(a) + 0.001, -0.25 * Math.sin(a), Math.cos(a), art(r < 18 ? "moon-small" : "moon"), dark);
}

/** The observatory, 36 by 27 dots, its slit open by `open` (0 to 1) and the
 * first `lamps` of its two windows and door alight. */
function observatory(d: Dots, art: Shot["art"], x: number, y: number, open: number, lamps: number): void {
  const dome = art("dome");
  d.carve(dome, x, y);
  d.sprite(dome, x, y);
  const gap = Math.round(13 * clamp01(open));
  if (gap > 0) {
    d.rect(x + 20, y + 14 - gap, 6, gap, 2);
    d.gradient(x + 21, y + 14 - gap, 4, gap, 15, 11);
  }
  if (lamps > 0) d.rect(x + 7, y + 19, 5, 5, 14);
  if (lamps > 1) d.rect(x + 24, y + 19, 5, 5, 14);
  if (lamps > 2) d.rect(x + 15, y + 19, 6, 8, 15);
}

/** The round field of the eyepiece closing in or opening out. */
function eyepiece(d: Dots, r: number, cx = 64, cy = 16): void {
  if (r > 70) return;
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 128; x++) {
      const q = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (q > r + 1.5) d.plot(x, y, 0);
      else if (q > r - 0.5) d.plot(x, y, 11);
    }
}

/** A star that matters: a cross of light, `size` dots each way. */
function glint(d: Dots, x: number, y: number, size: number, level = 15): void {
  if (size <= 0) return;
  d.line(x - size, y, x, y, 0, level);
  d.line(x, y, x + size, y, level, 0);
  d.line(x, y - size, x, y, 0, level);
  d.line(x, y, x, y + size, level, 0);
  d.glow(x, y, size * 0.9, level * 0.8, MAX);
}

/** A comet with its head at (x, y) and its tail blown along `angle`. */
function comet(d: Dots, x: number, y: number, r: number, angle: number, length: number, t: number, level = 15): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // as wide as the head where it leaves, so the two are one shape
  const back = r * 5;
  d.beam(x - cos * back, y - sin * back, angle, 0.19, length + back, level, 0, MAX, back);
  for (let i = 0; i < 11; i++) {
    const side = (i - 5) / 5;
    const k = length * (0.5 + 0.5 * rnd(i + 40));
    const fan = side * (r + k * 0.16) + Math.sin(t * 9 + i * 2);
    d.line(x - sin * side * r, y + cos * side * r, x + cos * k - sin * fan, y + sin * k + cos * fan, level * (i % 2 ? 1 : 0.85), 1);
  }
  d.glow(x, y, r * 2.6, level * 0.9, ADD);
  d.disc(x, y, r, level);
  d.disc(x - r * 0.15, y, r * 0.55, 15);
}

type Picture = (d: Dots, s: Shot, t: number) => void;

/** A sighting: the eyepiece opens on it, then its name and worth slam in over
 * the sky. `front` draws whatever passes in front of the words. */
function sighting(draw: Picture, cx = 64, room = 126, front?: Picture): SceneDef {
  const words = 0.42;
  return {
    durS: 1.8,
    enter: "iris",
    exit: "iris-close",
    draw(d, s) {
      const { t } = s;
      draw(d, s, t);
      const open = ramp(t, 0.02, words);
      if (open < 1) eyepiece(d, lerp(13, 74, ease.in(open)));
      const u = t - words;
      if (u > 0) {
        // dim the sky under the words, without an edge to the dimming
        const x0 = cx - room / 2;
        for (let x = x0; x < 128; x++) d.rect(x, 0, 1, 32, 3 * ramp(u, 0, 0.2) * Math.min(1, (x - x0) / 24), SUB);
        award(d, s, u, cx, room);
      }
      front?.(d, s, t);
    },
  };
}

// ─────────────── the video mode ───────────────

/** Dots on the panel for each unit of the rules' offset. */
const SCOPE_SCALE = 4;
/** How long the instructions stay up. */
const BRIEF_S = 1.7;

/** One photographic plate in its tray: `up` develops it from black. */
function plate(d: Dots, x: number, y: number, w: number, h: number, hit: boolean | null, up: number): void {
  d.rect(x, y, w, h, 0);
  d.box(x, y, w, h, 6 + 7 * up);
  if (up <= 0) return;
  const cx = x + w / 2 - 0.5;
  const cy = y + h / 2 - 0.5;
  for (let i = 0; i < 9; i++) d.plot(x + 2 + rnd(x + i * 2) * (w - 5), y + 2 + rnd(x + i * 2 + 1) * (h - 5), 6 * up, MAX);
  if (hit) {
    d.glow(cx, cy, h * 0.7, 7 * up, ADD);
    glint(d, cx, cy, h / 2 - 1, 15 * up);
    d.disc(cx, cy, 1.5, 15 * up, MAX);
  } else {
    // the tube moved: a smear
    d.line(x + 4, y + h - 5, x + w - 5, y + 4, 2 * up, 9 * up);
    d.line(x + 4, y + h - 4, x + w - 5, y + 5, 1 * up, 5 * up);
  }
}

/** All three are judged: the plates come up in the tray until the rules close
 * the mode. */
function develop(d: Dots, g: ScopeState, u: number): void {
  d.streaks(g.t, 61, 12, -Math.PI / 2, 14, 7, 4);
  d.printC("DEVELOPING", 64, 0, STYLE.bold);
  let won = 0;
  let last = -1;
  for (let i = 0; i < g.results.length; i++) {
    const k = u - 0.25 - i * 0.5;
    plate(d, 1 + i * 25, 11, 23, 21, g.results[i], ramp(k, 0, 0.35));
    d.glow(12 + i * 25, 21, 18, 12 * (1 - ramp(k, 0.3, 0.6)) * (k > 0.3 && g.results[i] ? 1 : 0));
    if (k > 0.3 && g.results[i]) {
      won++;
      last = 0.55 + i * 0.5;
    }
  }
  const hits = g.results.reduce<number>((n, r) => n + (r ? 1 : 0), 0);
  if (!won) return;
  const shown = fmtScore((g.points * won) / hits);
  const size = numberFor(shown, 52);
  d.slam(shown, 102, 15 + Math.floor((12 - size.font.h) / 2), size, u - last);
}

const alignGame: SceneDef = {
  durS: 10,
  enter: "iris",
  fps: 60, // the player is steering by it
  draw(d, s) {
    const g = s.live as ScopeState | undefined;
    if (!g) return;
    let judged = 0;
    while (judged < g.results.length && g.results[judged] !== null) judged++;
    const since = g.t - judged * g.every;
    if (!g.open && since > 0.6) {
      develop(d, g, since - 0.6);
      return;
    }
    const x = 64 + g.offset * SCOPE_SCALE;
    const r = g.window * SCOPE_SCALE;
    const brief = 1 - ease.inOut(ramp(s.t, BRIEF_S, BRIEF_S + 0.35));
    const cy = lerp(14, 16, brief);
    // the sky swings the other way: it is the tube that moves
    for (let i = 0; i < 46; i++) {
      const depth = 1 + (i % 3);
      const sx = rnd(i * 2) * 150 - g.offset * depth * 0.9;
      d.plot(sx - Math.floor(sx / 150) * 150 - 11, rnd(i * 2 + 1) * 28, 2 + depth * 1.6);
    }
    const on = Math.abs(g.offset) <= g.window;
    const left = (judged + 1) * g.every - g.t;
    const locking = g.open && left < 0.5;
    const beat = 0.5 + 0.5 * Math.sin(s.t * 10);
    // the star to catch, dead centre, always
    d.glow(64, cy, 15, on ? 9 : 5);
    glint(d, 64, cy, on ? 8 + beat * 3 : 6 + beat, 15);
    d.disc(64, cy, 2, 15);
    // the reticle: the star is fixed when it is anywhere inside the ring
    const level = locking ? 15 : on ? 13 : 9;
    const bold = locking ? 2.2 : 1.3;
    d.ring(x, cy, r + 0.5, bold, level, MAX);
    for (let side = -1; side <= 1; side += 2) {
      d.rect(x + side * (r + 5) - 2.5, cy, 6, 1, level, MAX);
      d.rect(x, cy + side * (r + 2) - 1.5, 1, 4, level, MAX);
      // brackets close on the ring as the shutter is about to go
      if (locking) d.rect(x + side * (r + 4 + left * 50) - 1, cy - 9, 2, 19, 15, MAX);
    }
    // the plates so far
    d.rect(0, 27, 128, 5, 0);
    d.print("ALIGN THE SCOPE", 2, 27, STYLE.tinyDim);
    for (let i = 0; i < g.results.length; i++) {
      const px = 98 + i * 11;
      if (g.results[i] === null) d.box(px, 28, 4, 3, 5);
      else if (g.results[i]) glint(d, px + 1, 29, 3, 15);
      else d.line(px, 28, px + 3, 31, 7);
    }
    // what it is and which buttons, out of the way well before the first star
    if (brief > 0) {
      const y = lerp(-11, 0, brief);
      d.rect(0, 0, 128, y + 10, 0);
      d.printC(s.caption, 64, y, lineFor(s.caption));
      d.rect(0, lerp(33, 23, brief), 128, 9, 0);
      d.printC(s.sub, 64, lerp(34, 24, brief), fit(s.sub, 126, INSTRUCTIONS));
    }
    // what became of the last star, said to one side: the next is already live
    if (judged && since >= 0 && since < 0.8) {
      const side = g.offset < -4 ? 107 : 21;
      if (g.results[judged - 1]) {
        d.ring(64, cy, 8 + since * 110, 2, 10 * (1 - since / 0.5), MAX);
        d.slam("FIXED", side, 10, STYLE.bold, since);
      } else d.slam("LOST", side, 10, STYLE.boldDim, since);
    }
  },
};
const INSTRUCTIONS = [STYLE.small, STYLE.tiny];

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: the dome opens and its light finds the name. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 3, 44, -3, 0, 10);
      const rise = ease.out(ramp(t, 0, 1.4));
      const my = lerp(38, 9, rise);
      d.glow(117, my, 30, 6);
      moon(d, art, 117, my, 9, 0.5 + 0.5 * ramp(t, 0.5, 3.6), 14);
      // one passes behind the name, and later a smaller one
      if (t > 2.1) comet(d, lerp(136, -40, ramp(t, 2.1, 3.3)), lerp(-3, 29, ramp(t, 2.1, 3.3)), 5, -0.18, 90, t);
      d.sprite(art("ridge"), 0, 22 + 3 * (1 - rise));
      observatory(d, art, -3, 4, ramp(t, 0.2, 0.7), 2);
      const swing = 0.04 + 0.05 * Math.sin(t * 1.3);
      const reach = ramp(t, 0.85, 1.55);
      d.beam(16, 11, lerp(-1.2, swing, ease.out(ramp(t, 0.5, 0.95))), 0.22, 34 + 130 * reach, 15 - 4 * ramp(t, 1.5, 2), 2, MAX);
      // each letter lights as the beam reaches it
      d.enter(s.caption, 73, 7, STYLE.title, t - 0.95, "type", 0.07);
      d.shine(s.caption, 73, 7, STYLE.title, ramp(t, 1.8, 2.3));
      d.shine(s.caption, 73, 7, STYLE.title, ramp(t, 3.1, 3.6));
      d.enter("PINBALL REVERIE", 75, 25, STYLE.tiny, t - 1.6, "type", 0.025);
    },
  },

  /** The ball goes round the back of the moon. */
  orbit: {
    durS: 1.43,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const cx = 27;
      const cy = 15.5;
      d.stars(t, 21, 26, -14, 0, 8);
      // small and dim round the back, big and bright across the front
      const a = 2.4 + t * 9.5;
      const ex = Math.cos(a) * 24;
      const ey = Math.sin(a) * 6;
      const x = cx + ex - ey * 0.2;
      const y = cy + ey - ex * 0.36;
      const near = Math.sin(a) > 0;
      ringTrail(d, cx, cy, a, false);
      if (!near) steelBall(d, x, y, 3);
      moon(d, s.art, cx, cy, 13.5, 0.72, 14, 0.14);
      ringTrail(d, cx, cy, a, true);
      if (near) {
        d.disc(x, y, 5.5, 0);
        steelBall(d, x, y, 4.7);
      }
      award(d, s, t - 0.1, 92, 70);
    },
  },

  /** An orbit while the moon is dark. */
  "eclipse-orbit": {
    durS: 1.6,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      d.corona(64, 16, 13 + 60 * ease.in(ramp(t, 0.05, 0.3)), t * 2, 15, 34);
      if (t > 0.2) {
        d.rays(64, 16, 14, t * 2.4, 8, 6);
        for (let i = 0; i < 5; i++) d.sparks(i % 2 ? 106 : 22, 16, t - 0.3 - i * 0.17, 200 + i * 60, 20, 90, 30, 0.8);
      }
      d.marquee(t, 13);
      award(d, s, t - 0.2);
    },
  },

  /** The bonus multiplier: the moon fills. `value` is the multiplier. */
  moon: {
    durS: 1.37,
    enter: "push-up",
    draw(d, s) {
      const { t } = s;
      const n = s.caption.slice(-1);
      d.stars(t, 31, 22, 0, -6, 7);
      const full = ease.inOut(ramp(t, 0.05, 0.6));
      d.glow(13, 16, 36, 9 * full);
      moon(d, s.art, 13, 16, 20, full, 15, 0.12);
      const u = t - 0.5;
      d.ring(13, 16, 20 + u * 120, 3, 14 * (1 - ramp(u, 0, 0.6)) * (u > 0 ? 1 : 0), MAX);
      d.enter("BONUS", 66, 2, STYLE.title, t - 0.1, "rise", 0.03);
      d.shine("BONUS", 66, 2, STYLE.title, ramp(t, 0.85, 1.25));
      // the moons so far, one for each step
      for (let i = 0; i < 5; i++) {
        const on = i < Number(n);
        d.disc(46 + i * 10, 24, 4, 0);
        if (on && !(i === Number(n) - 1 && u < 0)) moon(d, plain, 46 + i * 10, 24, 4, 1, 15);
        else d.ring(46 + i * 10, 24, 3.5, 1, 5);
      }
      if (u > 0) {
        d.punch(`×${n}`, 111, 16, STYLE.title, 1.7, u);
        d.shake(u - SLAM_S, 3);
      }
    },
  },

  /** The start of LUNAR ECLIPSE: shadow, black moon, fire. */
  eclipse: {
    durS: 2.125,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t } = s;
      const cx = 64;
      const cy = 16;
      const dark = ramp(t, 0.1, 0.72);
      const u = t - 0.78;
      if (u < 0) {
        d.stars(t, 41, 40, 0, 0, 5 + 7 * dark);
        d.glow(cx, cy, 62, 8 * (1 - dark));
        moon(d, s.art, cx, cy, 25, 1, 15);
        // the earth's shadow slides across and leaves the moon copper
        d.disc(lerp(cx + 62, cx, dark), cy, 32, 10, SUB);
        d.shake(t - 0.3, 2, 0.48);
        return;
      }
      d.corona(cx, cy, 15, t * 1.6, 15, 62 + 30 * Math.exp(-u * 5));
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      // the last bead of light on the rim
      if (u < 0.3) glint(d, cx + 10, cy - 11, 18 * (1 - u / 0.3));
      const title = titleFor(s.caption);
      const y = s.sub ? 3 : 9;
      d.slam(s.caption, 64, y, title, u - 0.28);
      d.shine(s.caption, 64, y, title, ramp(u, 0.75, 1.25));
      d.shake(u - 0.41, 4, 0.3);
      if (s.sub) d.slam(s.sub, 64, 20, lineFor(s.sub), u - 0.58);
    },
  },

  /** Everything is ready: one more orbit. */
  "eclipse-lit": {
    durS: 1.6,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      d.corona(64, 40, 21, t, 8, 30);
      d.slam(s.caption, 64, 2, titleFor(s.caption), t);
      d.shake(t - 0.13, 3);
      const sub = fit(s.sub, 96, [STYLE.bold, STYLE.small]);
      if (Math.floor(t * 6) % 3 || t < 0.5) d.enter(s.sub, 64, 20, sub, t - 0.25, "rise", 0.02);
      // chevrons climb both sides: up the orbit
      for (let i = 0; i < 4; i++)
        for (let side = -1; side <= 1; side += 2) {
          const y = 31 - (((t * 30 + i * 8) % 32) + 32) % 32;
          if (y < 17) continue;
          for (let k = 0; k < 5; k++) {
            d.plot(64 + side * 57 - k, y + k, 14);
            d.plot(64 + side * 57 + k, y + k, 14);
            d.plot(64 + side * 57 - k, y + k + 1, 10);
            d.plot(64 + side * 57 + k, y + k + 1, 10);
          }
        }
    },
  },

  /** The light comes back; then what it was all worth. */
  "eclipse-over": {
    durS: 2.6,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      if (t < 1.1) {
        d.stars(t, 41, 30, 0, 0, 9 - 4 * t);
        d.glow(64, 16, 62, 8 * ramp(t, 0.1, 1));
        moon(d, s.art, 64, 16, 25, 1, 13);
        const sx = lerp(64, 0, ease.in(ramp(t, 0, 1)));
        d.disc(sx, 16, 32, 10, SUB);
        veil(d, 8, 24, 4);
        d.slam(s.caption, 64, 9, titleFor(s.caption), t - 0.1);
        return;
      }
      const u = t - 1.1;
      d.rays(64, 16, 12, u, 6 * ramp(u, 0, 0.3), 4);
      d.enter(s.sub, 64, 0, titleFor(s.sub), u, "fly", 0.012);
      const size = numberFor(s.points);
      d.sparks(64, 22, u - 0.48, 90, 30, 110, 60, 0.8);
      d.slam(s.points, 64, 14, size, u - 0.35);
      d.shine(s.points, 64, 14, size, ramp(u, 0.75, 1.25));
      d.shake(u - 0.48, 4);
    },
  },

  /** Three comets, three targets. */
  bank: {
    durS: 1.5,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      d.stars(t, 51, 24, 0, 0, 7);
      const u = t - 0.44;
      for (let i = 0; i < 3; i++) {
        const x = 24 + i * 40;
        const hit = 0.2 + i * 0.1;
        const k = t - hit;
        if (k < 0) {
          const q = clampPast(t, hit - 0.26, hit);
          if (q > 0) comet(d, lerp(x + 50, x, q), lerp(-34, 22, q), 4.5, -0.85, 60, t);
          d.gradient(x - 10, 14, 20, 18, 11, 3);
          d.box(x - 10, 14, 20, 18, 14);
          d.disc(x - 0.5, 22.5, 5, 2);
          d.disc(x - 0.5, 22.5, 3.5, 15);
        } else {
          d.glow(x, 24, 34, 14 * (1 - ramp(k, 0, 0.3)), ADD);
          d.sparks(x, 24, k, 300 + i * 50, 24, 110, 90, 0.8);
        }
      }
      for (let i = 0; i < 3; i++) d.shake(t - 0.2 - i * 0.1, 2, 0.12);
      if (u > 0) {
        // the dust they kicked up, still falling
        for (let i = 0; i < 3; i++) d.glow(24 + i * 40, 30, 34, 7 * (1 - ramp(u, 0.2, 1.1)), ADD);
        d.streaks(t, 13, 20, Math.PI / 2, 70, 7, 9 * (1 - ramp(u, 0.3, 1)));
        award(d, s, u);
      }
    },
  },

  /** Sighting: a great comet drags its tail right across the field. */
  comet: sighting((d, _s, t) => {
    d.stars(t, 61, 40, 12, 0, 9);
    const u = ease.out(ramp(t, 0, 1.2));
    comet(d, lerp(110, 13, u) + Math.sin(t * 3), lerp(9, 20, u), 8, -0.16, 150, t);
  }, 82, 90),

  /** Sighting: the sky falls, over the ridge. */
  meteors: sighting((d, s, t) => {
    d.stars(t, 71, 26, 0, 0, 7);
    d.gradient(0, 14, 128, 18, 0, 5, MAX);
    for (let i = 0; i < 12; i++) meteor(d, t, i, false);
    for (let i = 0; i < 10; i++) meteor(d, t, i, true);
    d.sprite(s.art("ridge"), 0, 22);
  }, 64, 126, (d, _s, t) => {
    // and one that nearly lands on the observers
    const k = ramp(t, 1.18, 1.5);
    if (k <= 0) return;
    const x = lerp(158, 22, k);
    const y = lerp(-38, 28, k);
    if (k < 1) {
      d.limb(x + 90, y - 44, 1, x, y, 5, 0);
      d.limb(x + 90, y - 44, 0, x, y, 3.6, 12);
      d.limb(x + 50, y - 24.5, 0, x, y, 2.4, 15);
      d.glow(x, y, 13, 9);
      return;
    }
    const u = t - 1.5;
    d.glow(22, 28, 60, 15 * (1 - ramp(u, 0, 0.25)));
    d.sparks(22, 28, u, 640, 26, 110, 120, 0.6);
    d.shake(u, 4, 0.28);
  }),

  /** Sighting: a horse's head of dust, black against the glow behind it. */
  nebula: sighting((d, s, t) => {
    d.stars(t, 81, 26, -5, 0, 8);
    d.glow(26, 20, 58, 9);
    for (let i = 0; i < 7; i++) {
      // curtains of gas behind, each breathing in its own time
      const x = 4 + i * 11 + 2 * Math.sin(t * 1.4 + i * 1.9);
      d.glow(x, 12 + 7 * Math.sin(i * 2.3), 15 + 3 * Math.sin(t * 1.1 + i), 5);
    }
    d.sprite(s.art("horse"), -4 + t * 1.6, 0);
    d.stars(t, 181, 12, -16, 0, 13);
    glint(d, 9 - t * 2, 6, 3 + 2 * Math.sin(t * 6));
    glint(d, 53 - t * 2, 5, 2.5 + 2 * Math.sin(t * 5 + 2));
  }, 90, 74),

  /** Sighting: a star falls in on itself, and then does not. */
  supernova: {
    durS: 1.7,
    enter: "iris-close",
    exit: "flash",
    draw(d, s) {
      const { t } = s;
      const bang = 0.5;
      const u = t - bang;
      d.stars(t, 91, 40, 0, 0, 9);
      if (u < 0) {
        const k = ramp(t, 0.05, bang);
        // light running inwards
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4;
          const r = (1 - ((t * 1.9 + rnd(i)) % 1)) * 60;
          d.line(64 + Math.cos(a) * (r + 7), 16 + Math.sin(a) * (r + 7) * 0.6, 64 + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.6, 0, 11 * k);
        }
        const r = lerp(11, 2.5, ease.in(k)) + 0.8 * Math.sin(t * 50);
        d.glow(64, 16, r * 3.4, 12);
        d.disc(64, 16, r, 15);
        eyepiece(d, lerp(13, 74, ease.in(ramp(t, 0, 0.35))));
        d.shake(t - 0.15, 1.5, 0.6);
        return;
      }
      d.rays(64, 16, 18, 0.4 + u * 0.6, 11 * (1 - ramp(u, 0.2, 1.1)) + 3, 4);
      d.glow(64, 16, 90, 15 * (1 - ramp(u, 0, 0.6)), ADD);
      d.ring(64, 16, u * 150, 7, 15 * (1 - ramp(u, 0, 0.55)), MAX);
      d.ring(64, 16, u * 95, 3, 12 * (1 - ramp(u, 0.1, 0.8)), MAX);
      d.sparks(64, 16, u, 400, 46, 190, 0, 1.1);
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      award(d, s, u - 0.12);
      d.shake(u, 5, 0.35);
    },
  },

  /** A sighting or a full set of stars is worth one orbit. */
  "orbit-spotted": {
    durS: 1,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const a = -2 + t * 9;
      d.stars(t, 21, 20, -10, 0, 7);
      for (let i = 0; i < 40; i++) {
        const b = (i / 40) * TAU;
        d.plot(17 + Math.cos(b) * 15, 16 + Math.sin(b) * 13, 5);
      }
      for (let i = 20; i > 0; i--) d.disc(17 + Math.cos(a - i * 0.07) * 15, 16 + Math.sin(a - i * 0.07) * 13, 1.2, 13 * (1 - i / 21), MAX);
      d.stamp(s.art("planet"), 17, 16, 0.62);
      steelBall(d, 17 + Math.cos(a) * 15, 16 + Math.sin(a) * 13, 3);
      const gap = s.caption.indexOf(" ");
      const first = s.caption.slice(0, gap);
      const second = s.caption.slice(gap + 1);
      d.slam(first, 81, 2, STYLE.title, t - 0.1);
      d.slam(second, 81, 17, STYLE.title, t - 0.25);
      d.shine(second, 81, 17, STYLE.title, ramp(t, 0.5, 0.9));
      d.shake(t - 0.38, 3);
    },
  },

  /** The video mode itself. */
  "align-game": alignGame,

  /** The plate comes out of the tray: `marks` says which stars are on it, and
   * `value` what they paid. */
  stars: {
    durS: 1.7,
    enter: "blinds",
    draw(d, s) {
      const { t } = s;
      const n = s.marks.reduce<number>((sum, hit) => sum + (hit ? 1 : 0), 0);
      const all = n > 0 && n === s.marks.length;
      // the plate itself, tipped towards us as it is lifted
      const top = lerp(20, 1, ease.back(ramp(t, 0, 0.28)));
      d.rect(27, top, 101, 31, 1);
      const words = ramp(t, 0.42, 0.55);
      d.box(27, top, 101, 30, 9 - 6 * words);
      for (let i = 0; i < 22; i++) d.plot(30 + rnd(700 + i * 2) * 94, top + 2 + rnd(701 + i * 2) * 26, 4, MAX);
      for (let i = 0; i < s.marks.length; i++) {
        const x = 46 + i * 31;
        const u = t - 0.1 - i * 0.06;
        if (u < 0) continue;
        if (s.marks[i]) {
          glint(d, x, top + 14, 11 + 7 * Math.exp(-u * 9), 15 - 7 * words);
          d.disc(x, top + 14, 2.2, 15 - 7 * words, MAX);
        } else for (let k = 0; k < 3; k++) d.line(x - 9, top + 19 + k, x + 9, top + 8 + k, 1, 7 - 2 * words - k);
      }
      if (all) for (let i = 0; i < 3; i++) d.sparks(40 + i * 36, 10, t - 0.62 - i * 0.18, 500 + i * 40, 22, 90, 60, 0.8);
      // the keeper's verdict
      const hop = all ? Math.abs(Math.sin(t * 9)) * 4 : n ? 0 : Math.sin(t * 3) * 0.6;
      const pose = n ? 0 : 1;
      d.carve(s.art("keeper"), 1, 2 - hop, pose);
      d.sprite(s.art("keeper"), 1, 2 - hop, pose);
      prize(d, s.caption, s.points, t - 0.42, 77, 98);
    },
  },

  /** Skill shot: the dome opens and the first light falls in. */
  "first-light": {
    durS: 1.4,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 3, 34, -2, 0, 9);
      const swing = ease.out(ramp(t, 0.08, 0.42));
      d.beam(20, 12, lerp(-1.6, -0.24, swing), 0.3, 150, 13, 3, MAX);
      d.sprite(art("ridge"), 0, 22);
      observatory(d, art, -3, 4, ramp(t, 0, 0.12), 3);
      d.glow(20, 11, 20, 10 * (1 - ramp(t, 0.1, 0.5)));
      glint(d, 20, 11, 6 + 3 * Math.sin(t * 20));
      award(d, s, t - 0.2, 84, 86);
    },
  },

  /** The night is over: the moon goes down, the lamps go out, the keeper goes
   * home, and the score is the last light on. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const dusk = ramp(t, 0.4, 1.3);
      d.stars(t, 3, 40, -2, 0, 10 - 5 * dusk);
      const set = ease.in(ramp(t, 0, 1.5));
      d.glow(44, lerp(9, 38, set), 34, 7 * (1 - set));
      moon(d, art, 44, lerp(9, 38, set), 11, 0.9, 14 - 4 * set);
      d.sprite(art("ridge"), 0, 22);
      // lamps out one by one, then the slit closes
      observatory(d, art, 1, 4, 1 - ease.inOut(ramp(t, 0.75, 1.15)), t < 0.45 ? 3 : t < 0.65 ? 2 : t < 0.85 ? 1 : 0);
      d.fade(1 - 0.6 * dusk - 0.2 * ramp(t, 2, 2.4));
      if (t > 0.6) {
        const x = lerp(16, -24, ramp(t, 0.8, 2.3));
        const y = 16 - Math.abs(Math.sin(t * 9));
        const step = Math.floor(t * 6);
        d.glow(x + 2, 26, 17, 9 + 2 * Math.sin(t * 23));
        d.carve(art("home"), x, y, step);
        d.sprite(art("home"), x, y, step);
      }
      prize(d, s.caption, s.points, t - 0.35, 84, 86);
    },
  },
};

/** The glowing path behind the ball round the moon, its far or near half. */
function ringTrail(d: Dots, cx: number, cy: number, a: number, front: boolean): void {
  for (let i = 30; i > 0; i--) {
    const b = a - i * 0.06;
    const ex = Math.cos(b) * 24;
    const ey = Math.sin(b) * 6;
    if (ey > 0 === front) d.disc(cx + ex - ey * 0.2, cy + ey - ex * 0.36, 2.6 * (1 - i / 34), (front ? 15 : 10) * (1 - i / 31), MAX);
  }
}

/** One of a shower, over and over: all fall along the same slant, the near
 * ones longer, faster and brighter. */
function meteor(d: Dots, t: number, i: number, near: boolean): void {
  const seed = near ? 30 : 60;
  const every = near ? 0.8 : 1.15;
  const turn = (t + rnd(seed + i) * 7) / every + i / (near ? 10 : 12);
  const k = (turn - Math.floor(turn)) / (near ? 0.5 : 0.7);
  const x = -14 + rnd(seed + i * 5 + Math.floor(turn) * 11) * 150;
  if (k < 1) {
    const length = near ? 46 : 22;
    const mx = x + (1 - k) * 76;
    const my = 27 - (1 - k) * 37;
    d.line(mx + length, my - length * 0.487, mx, my, 0, near ? 15 : 10);
    if (!near) return;
    d.line(mx + length * 0.7, my - length * 0.34 - 1, mx + 1, my - 1, 0, 12);
    d.disc(mx, my, 1.6, 15);
  } else if (near) {
    const u = (k - 1) * 0.5 * every;
    d.glow(x, 27, 20, 13 * (1 - ramp(u, 0, 0.22)));
    d.sparks(x, 26, u, seed * 10 + i * 30, 9, 60, 130, 0.4);
  }
}

const plain = (): typeof NO_SPRITE => NO_SPRITE;
const clampPast = (t: number, a: number, b: number): number => (t < a ? 0 : (t - a) / (b - a));

const book: SceneBook = {
  scenes,
  /** A slow moon crossing behind the score; in an eclipse, a black one behind
   * the seconds with the fire streaming off it. */
  ambient(d, t, art, mode) {
    d.stars(t, 3, 26, -1.5, 0, 4);
    if (mode) d.corona(114, 10, 11.5, t * 0.5, 6, 26);
    else moon(d, art, ((t * 1.6 + 20) % 190) - 30, 15, 14, 0.5 + 0.5 * Math.sin(t * 0.06), 3, 0.15);
  },
  attract: [
    ["comet", { caption: "COMET", value: 5000 }],
    ["eclipse", { caption: "LUNAR ECLIPSE", sub: "ALL SCORES ×2" }],
    ["supernova", { caption: "SUPERNOVA", value: 25000 }],
  ],
};
export default book;
