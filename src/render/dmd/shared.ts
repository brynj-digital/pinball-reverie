import { fmtScore, type SceneDef, type Shot } from "./book";
import {
  MAX, SLAM_S, STYLE, SUB, clamp01, ease, lerp, lineFor, numberFor, ramp, rnd, titleFor, type Dots,
} from "./Dots";

/**
 * Scenes every table has, by name: the machine's own moments (ball, saved,
 * tilt, game over) and general-purpose ones (`award`, `jackpot`, `skill`) for
 * a table to call with its own words. A table's book may redefine any of them.
 */

/** How long a caption has the panel to itself before its points land. */
const BEAT_S = 0.34;

/**
 * A caption and its points: the heart of most award scenes. The caption hits
 * the middle of the panel alone, then makes room at the top as the points land
 * beneath it. It ends with two clear rows above and below, so bulbs round the
 * edge (drawn first) stay clear of it. Allow it 0.5 s, and as long again for
 * the points to be read.
 */
export function prize(d: Dots, caption: string, points: string, t: number, cx = 64, room = 126): void {
  const u = t - BEAT_S;
  const title = titleFor(caption, room);
  const mid = Math.floor((32 - title.font.h) / 2);
  if (!points || u < 0) {
    d.slam(caption, cx, mid, title, t);
    d.shine(caption, cx, mid, title, ramp(t, 0.5, 1));
    d.shake(t - SLAM_S);
    return;
  }
  const size = numberFor(points, room);
  const y = 13 + Math.floor((16 - size.font.h) / 2);
  d.printC(caption, cx, lerp(mid, 2, ease.out(ramp(u, 0, 0.1))), lineFor(caption, room));
  d.slam(points, cx, y, size, u);
  d.shine(points, cx, y, size, ramp(u, 0.35, 0.85));
  d.shake(u - SLAM_S, 3);
}

/** What a scene was given, as large as it goes: caption and points, or caption
 * and `sub` on two lines, or the caption alone. */
export function award(d: Dots, s: Shot, t: number, cx = 64, room = 126): void {
  if (s.points || !s.sub) {
    prize(d, s.caption, s.points, t, cx, room);
    return;
  }
  const title = titleFor(s.caption, room);
  const under = lineFor(s.sub, room);
  const gap = Math.floor((32 - title.font.h - under.font.h) / 3);
  const y = 32 - gap - under.font.h;
  d.slam(s.caption, cx, gap, title, t);
  d.slam(s.sub, cx, y, under, t - 0.18);
  d.shine(s.sub, cx, y, under, ramp(t, 0.6, 1.1));
  d.shake(t - SLAM_S);
}

/** The pinball itself: sky above, dark horizon, the table's glow beneath. */
export function steelBall(d: Dots, cx: number, cy: number, r: number): void {
  const y1 = Math.min(31, Math.ceil(cy + r));
  const x1 = Math.min(127, Math.ceil(cx + r));
  for (let y = Math.max(0, Math.floor(cy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= x1; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      // the horizon bends round the ball
      const h = ny + 0.45 * nx * nx - 0.12;
      let v = h < 0 ? lerp(7, 14, Math.min(1, -h * 1.3)) : h < 0.16 ? 1 : lerp(4, 11, (h - 0.16) * 1.4);
      v *= 1 - 0.55 * d2 ** 4;
      const gx = nx + 0.38;
      const gy = ny + 0.5;
      v += 14 * Math.max(0, 1 - (gx * gx + gy * gy) * 16);
      d.plot(x, y, v);
    }
}

/** Yellow-and-black tape along the top and bottom, sliding. */
function tape(d: Dots, t: number, rows: number, level: number): void {
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < 128; x++) {
      const on = (((x + y - Math.floor(t * 24)) % 12) + 12) % 12 < 6;
      d.plot(x, y, on ? level : 0);
      d.plot(127 - x, 31 - y, on ? level : 0);
    }
}

/** A pair of flippers at the foot of the panel; `up` 0 rest, 1 raised. */
export function bats(d: Dots, up: number): void {
  const tip = lerp(33, 19, up);
  for (const side of [-1, 1]) {
    d.limb(64 + side * 41, 26, 5, 64 + side * 13, tip, 2.5, 0);
    d.limb(64 + side * 41, 26, 3.5, 64 + side * 13, tip, 1.5, 11);
    d.limb(64 + side * 41, 25, 1.5, 64 + side * 16, tip - 0.5, 0.5, 15);
  }
}

/** A rocket up to (x, y), lit at time 0, bursting 0.35 s later. */
export function firework(d: Dots, t: number, x: number, y: number, seed: number): void {
  if (t < 0) return;
  if (t < 0.35) {
    const u = ease.out(t / 0.35);
    d.line(x, lerp(34, y, u) + 5 * (1 - u) + 2, x, lerp(34, y, u), 2, 14);
    return;
  }
  const u = t - 0.35;
  d.glow(x, y, 34, 13 * (1 - ramp(u, 0, 0.4)));
  d.disc(x, y, 5 * (1 - ramp(u, 0, 0.12)), 15, MAX);
  d.sparks(x, y, u, seed, 32, 78, 26, 1.2);
  d.sparks(x, y, u, seed + 500, 16, 40, 20, 1, 13);
}

/**
 * The plumb bob that feels a shove: a brass weight on a rod, hung through a
 * ring. Touch the ring and the machine tilts. `lean` runs -1 to 1, rim to rim.
 */
function plumb(d: Dots, cx: number, lean: number, ring: number): void {
  const x = cx + lean * 8;
  const y = 18 - Math.abs(lean);
  hoop(d, cx, Math.PI, ring);
  d.limb(cx, -4, 1.6, x, y - 5, 1.6, 0);
  d.line(cx, -4, x, y - 5, 9, 14);
  d.disc(x, y, 7, 0);
  d.sphere(x, y, 6, 15, -0.5, -0.5, 0.7);
  for (let i = 0; i < 7; i++) d.line(x - (6 - i) * 0.75, y + 5 + i, x + (6 - i) * 0.75, y + 5 + i, 13 - i * 0.5, 5, 0);
  d.rect(x - 2, y - 7, 5, 2, 12);
  hoop(d, cx, 0, ring);
}

/** The far or near half of the ring. */
function hoop(d: Dots, cx: number, from: number, level: number): void {
  for (let i = 0; i <= 32; i++) {
    const a = from + (i / 32) * Math.PI;
    d.plot(cx + Math.cos(a) * 14, 22 + Math.sin(a) * 4, level);
    d.plot(cx + Math.cos(a) * 14, 23 + Math.sin(a) * 4, level * 0.6);
  }
}

const TILT = ["T", "I", "L", "T"];
const TILT_X = [64, 79, 92, 108];

export const sharedScenes: Record<string, SceneDef> = {
  /** A new ball: `caption` "BALL 2"; the number fills the panel. */
  ball: {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const number = s.caption.slice(-1);
      d.streaks(t, 11, 14, Math.PI, 160 * (1 - ramp(t, 0.1, 0.7)) + 20, 16, 7 * (1 - ramp(t, 0.5, 1.2)));
      const x = lerp(-18, 17, ease.out(ramp(t, 0, 0.45)));
      d.glow(x, 17, 24, 5);
      steelBall(d, x, 15.5, 15);
      const y = s.sub ? 3 : 9;
      d.enter("BALL", 60, y, STYLE.title, t - 0.15);
      d.shine("BALL", 60, y, STYLE.title, ramp(t, 0.7, 1.1));
      if (s.sub) d.enter(s.sub, 66, 20, lineFor(s.sub, 66), t - 0.45, "type", 0.03);
      d.punch(number, 113, 16, STYLE.score, 1.75, t - 0.35);
      d.shake(t - 0.35 - SLAM_S, 3);
    },
  },

  /** The saver: the ball drops, the bats throw it back. */
  saved: {
    durS: 1.2,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const hit = 0.26;
      const u = t - hit;
      if (u > 0) d.rays(64, 24, 14, t * 1.5, 7 * ramp(u, 0, 0.15), 8);
      bats(d, u < 0 ? 0 : 1 - ramp(u, 0.3, 0.6));
      const y = u < 0 ? lerp(-8, 17, (t / hit) ** 2) : lerp(17, -60, ramp(u, 0, 0.3));
      d.line(64, y - 12 * Math.sign(-u), 64, y, 0, 9);
      steelBall(d, 64, y, 7);
      d.glow(64, 20, 40, 14 * (1 - ramp(u, 0, 0.2)) * (u > 0 ? 1 : 0));
      d.sparks(64, 20, u, 40, 26, 90, 40, 0.7);
      const title = titleFor(s.caption);
      d.slam(s.caption, 64, 6, title, u - 0.05);
      d.shine(s.caption, 64, 6, title, ramp(u, 0.35, 0.8));
      d.shake(u, 3);
    },
  },

  /** Too many shoves: the bob hits its ring and the panel dies. */
  tilt: {
    durS: 3.5,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const hit = 0.14;
      const u = t - hit;
      tape(d, t * 0.5, 32, 3);
      d.rect(0, 0, 38, 32, 0);
      d.rect(44, 3, 84, 26, 0);
      const lean = u < 0 ? t / hit : Math.cos(u * 8) * Math.exp(-u * 0.9);
      plumb(d, 19, lean, u > 0 && u < 1.6 && Math.floor(u * 10) % 2 === 0 ? 15 : 7);
      d.glow(34, 22, 40, 15 * (1 - ramp(u, 0, 0.3)) * (u > 0 ? 1 : 0));
      d.sparks(33, 22, u, 31, 26, 90, 70, 0.8);
      for (let i = 0; i < 4; i++) {
        // the letters stand, sway, then lean and slide off one at a time
        const off = t - 1.55 - ((i * 3) % 4) * 0.36;
        const slip = off > 0 ? off * off * 75 : 0;
        const sway = Math.cos(u * 8) * Math.exp(-u * 1.4) * 0.5;
        const land = clamp01((u - i * 0.05) / SLAM_S);
        if (u > i * 0.05 && slip < 32)
          d.printZoom(TILT[i], TILT_X[i] + slip * 0.25, 16 + slip, STYLE.title, lerp(4, 1.9, land * land), u < 0.25 ? 15 : -1, sway + Math.min(0.9, off > 0 ? off * 2.2 : 0));
      }
      d.shake(u, 6, 0.6);
      // the glass fails a column at a time, each with a last flicker
      for (let x = 0; x < 128; x++) {
        const left = 1.5 + rnd(x + 40) * 1.7 - t;
        if (left < 0) d.rect(x, 0, 1, 32, 0);
        else if (left < 0.12) d.rect(x, 0, 1, 32, Math.floor(left * 50) % 2 ? 9 : 0);
      }
    },
  },

  /** One more shove and it tilts. */
  careful: {
    durS: 0.8,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const near = Math.max(0, 1 - Math.abs(t - 0.16) / 0.1);
      tape(d, t * 2, 4, 10);
      d.rect(0, 0, 36, 32, 0);
      plumb(d, 18, 0.86 * Math.sin(Math.min(t, 0.16) * 9.8) * Math.exp(-Math.max(0, t - 0.16) * 1.5) * Math.cos(Math.max(0, t - 0.16) * 11), near > 0 || Math.floor(t * 12) % 2 ? 15 : 7);
      d.glow(32, 22, 18, 10 * near);
      const k = 1 - ramp(t, 0.1, 0.6);
      const beat = Math.floor(t * 30);
      const style = Math.floor(t * 8) % 2 ? STYLE.title : STYLE.hot;
      d.printC(s.caption, 81 + (rnd(beat) - 0.5) * 6 * k, 10 + (rnd(beat + 9) - 0.5) * 4 * k, style);
    },
  },

  /** The ball goes, then the bulbs, one by one. `value` is the final score. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t } = s;
      const dark = ramp(t, 1.1, 2.4);
      d.marquee(t * 0.6, 12, 4, 1 - dark);
      d.glow(64, 36, 70, 6 * (1 - dark));
      if (t < 0.8) {
        bats(d, t < 0.42 ? 0 : 1 - ramp(t, 0.5, 0.8)); // too late
        steelBall(d, 64, lerp(-9, 44, ramp(t, 0.08, 0.46) ** 2), 7);
      }
      award(d, s, t - 0.5);
    },
  },

  /** A place on the board: `value` is the score, `sub` the place it took. */
  highscore: {
    durS: 2.8,
    enter: "flash",
    exit: "dissolve",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.8;
      // four bursts, one to a beat, each lighting what is in front of it
      const last = Math.min(3, Math.floor((t + 0.1) / 0.7));
      for (let i = 0; i <= last; i++) {
        const k = t - i * 0.7;
        const x = BURSTS[i];
        d.glow(x, 14, 70, 11 * (1 - ramp(k, 0, 0.45)) * (k > 0 ? 1 : 0));
        d.sparks(x, 13, k, i * 90, 44, 120, 34, 1.5);
        d.sparks(x, 13, k, i * 90 + 500, 20, 60, 24, 1.2, 13);
        d.ring(x, 13, k * 90, 2, 12 * (1 - ramp(k, 0, 0.4)), MAX);
      }
      if (u < 0 || !s.points) {
        const title = titleFor(s.caption);
        d.slam(s.caption, 64, 9, title, t - 0.05);
        d.shake(t - 0.05 - SLAM_S);
        return;
      }
      const placed = t > 2.1 && s.sub;
      const head = placed ? s.sub : s.caption;
      const count = ramp(u, 0, 0.65);
      const shown = count < 1 ? fmtScore(s.value * ease.out(count)) : s.points;
      const size = numberFor(s.points);
      const y = 13 + Math.floor((16 - size.font.h) / 2);
      d.printC(head, 64, 2, placed && t < 2.2 ? HOT_LINE : lineFor(head));
      d.printC(shown, 64, y, size);
      if (count >= 1) d.slam(s.points, 64, y, size, u - 0.65 + SLAM_S); // home with a thump
      d.shine(s.points, 64, y, size, ramp(t, 1.7, 2.1));
      d.shake(t - 1.45, 3);
      d.shake(t - 2.1, 2);
    },
  },

  /** A skill shot: the ball buries itself in the bullseye. */
  skill: {
    durS: 1.4,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.16;
      const pop = u > 0 ? 1 + 0.25 * Math.exp(-u * 9) * Math.cos(u * 30) : 1;
      const chase = Math.floor(u * 9) % 4;
      for (let i = 0; i < 4; i++) d.disc(16, 16, (15.5 - i * 4) * pop, i % 2 ? 2 : u > 0.3 && 3 - i === chase ? 15 : 12 - i);
      if (u < 0) {
        const k = t / 0.16;
        d.line(lerp(150, 30, k), 16, lerp(128, 16, k), 16, 2, 15);
        steelBall(d, lerp(128, 16, k), 16, 5);
        return;
      }
      // cracks run out from where it went in
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3;
        const r = (9 + rnd(i) * 7) * ease.out(ramp(u, 0, 0.2));
        const bend = a + 0.35 * (rnd(i + 20) - 0.5);
        d.line(16 + Math.cos(a) * 4, 16 + Math.sin(a) * 4, 16 + Math.cos(bend) * r, 16 + Math.sin(bend) * r, 0, 0, 0);
      }
      const quiver = Math.exp(-u * 5) * Math.sin(u * 90) * 1.6;
      d.disc(16 + quiver, 16, 6, 0);
      steelBall(d, 16 + quiver, 16, 5);
      d.glow(16, 16, 30, 14 * (1 - ramp(u, 0, 0.25)));
      d.sparks(16, 16, u, 7, 22, 80, 30, 0.7);
      d.sparks(16, 18, u - 0.1, 77, 14, 45, 90, 1);
      award(d, s, u, 80, 94);
    },
  },

  /** Any award: words, points, turning light. */
  award: {
    durS: 1.4,
    draw(d, s) {
      d.rays(64, 16, 12, s.t * 0.8, 5, 4);
      award(d, s, s.t);
    },
  },

  /** The big one. */
  jackpot: {
    durS: 1.9,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      d.rays(64, 16, 10, t * 2, 8, 2);
      for (let i = 0; i < 5; i++) d.sparks(i % 2 ? 112 : 16, 20, t - 0.25 - i * 0.22, i * 60, 20, 80, 50, 0.9);
      d.marquee(t, 14);
      award(d, s, t);
    },
  },
};

const BURSTS = [30, 98, 64, 64];
const HOT_LINE = { ...STYLE.bold, shade: 15 };

/** Dims everything but a band behind words, for captions over busy pictures. */
export function veil(d: Dots, y0: number, y1: number, by = 6): void {
  d.rect(0, y0, 128, y1 - y0, by, SUB);
}

/** A caption along the foot of a picture, over a veil. */
export function footer(d: Dots, text: string, t: number): void {
  const style = lineFor(text, 126);
  const y = 31 - style.font.h;
  veil(d, y - 2, 32, 5);
  d.enter(text, 64, y, style, t, "type", 0.02);
  d.shine(text, 64, y, style, ramp(t, 0.5, 1));
}
