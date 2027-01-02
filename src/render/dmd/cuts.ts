import { DMD_COLS, DMD_ROWS, clamp01, ease, rnd } from "./Dots";

/**
 * How one scene gives way to the next. Every cut takes the old picture and the
 * new one, both complete, so a scene never knows it is being cut to.
 */
export type Cut =
  /** A bright edge crosses the panel. */
  | "wipe"
  | "wipe-left"
  /** The new picture shoves the old one out. */
  | "push-left"
  | "push-right"
  | "push-up"
  | "push-down"
  /** A circle opens on the new picture, or closes on the old one. */
  | "iris"
  | "iris-close"
  | "blinds"
  | "dissolve"
  /** White, then the new picture underneath: jackpots and strikes. */
  | "flash"
  | "none";

export const CUT_S: Record<Cut, number> = {
  wipe: 0.2,
  "wipe-left": 0.2,
  "push-left": 0.22,
  "push-right": 0.22,
  "push-up": 0.2,
  "push-down": 0.2,
  iris: 0.28,
  "iris-close": 0.28,
  blinds: 0.25,
  dissolve: 0.28,
  flash: 0.15,
  none: 0,
};

/** Order in which dots change over in a dissolve. */
const GRAIN = Uint8Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => rnd(i) * 255);

/** Write the picture `u` (0 to 1) of the way through a cut. */
export function mixCut(cut: Cut, u: number, old: Uint8Array, next: Uint8Array, out: Uint8Array): void {
  const k = clamp01(u);
  if (cut === "push-up" || cut === "push-down") {
    const by = Math.round(ease.out(k) * DMD_ROWS);
    const up = cut === "push-up";
    for (let y = 0; y < DMD_ROWS; y++) {
      const from = up ? y + by : y - by;
      const inOld = from >= 0 && from < DMD_ROWS;
      const src = inOld ? old : next;
      const row = (inOld ? from : up ? from - DMD_ROWS : from + DMD_ROWS) * DMD_COLS;
      for (let x = 0; x < DMD_COLS; x++) out[y * DMD_COLS + x] = src[row + x];
    }
    return;
  }
  const edge = k * (DMD_COLS + 10);
  const by = Math.round(ease.out(k) * DMD_COLS);
  const opening = cut === "iris";
  const radius = (opening ? ease.in(k) * 0.6 + k * 0.4 : 1 - k) * 70;
  for (let y = 0, i = 0; y < DMD_ROWS; y++)
    for (let x = 0; x < DMD_COLS; x++, i++) {
      let v: number;
      switch (cut) {
        case "wipe":
        case "wipe-left": {
          // the leading edge leans, and trails a few bright dots
          const ahead = (cut === "wipe" ? x : DMD_COLS - 1 - x) + y * 0.3 - edge;
          v = ahead > 0 ? old[i] : next[i];
          if (ahead > -7 && ahead <= 1) v = Math.max(v, Math.min(15, Math.round(15 + ahead * 2)));
          break;
        }
        case "push-left":
          v = x + by < DMD_COLS ? old[i + by] : next[i + by - DMD_COLS];
          break;
        case "push-right":
          v = x - by >= 0 ? old[i - by] : next[i - by + DMD_COLS];
          break;
        case "iris":
        case "iris-close": {
          const d = Math.sqrt((x - 63.5) ** 2 + (y - 15.5) ** 2);
          v = d < radius === opening ? next[i] : old[i];
          if (Math.abs(d - radius) < 1.2 && k < 0.95) v = 15;
          break;
        }
        case "blinds": {
          const slat = y & 7;
          v = slat < k * 9 ? next[i] : old[i];
          if (slat === Math.floor(k * 9)) v = Math.max(v, 12);
          break;
        }
        case "dissolve":
          v = GRAIN[i] < k * 255 ? next[i] : old[i];
          break;
        case "flash":
          v = k < 0.3 ? Math.max(old[i], 15) : Math.max(next[i], Math.round(15 * (1 - (k - 0.3) / 0.7)));
          break;
        default:
          v = next[i];
      }
      out[i] = v;
    }
}
