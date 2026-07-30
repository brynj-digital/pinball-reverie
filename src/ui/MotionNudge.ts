/**
 * Shake-to-nudge (style guide §8). The phone IS the cabinet: a sharp shove of
 * the device fires the same `Input.fireNudge` a swipe or an arrow key would,
 * so it feeds the same tilt budget — shake it too often and the machine tilts,
 * exactly like leaning on a real one.
 *
 * Signal: `DeviceMotionEvent.acceleration` (gravity already removed). Where a
 * browser only offers `accelerationIncludingGravity` we high-pass it — a
 * running low-pass estimate of gravity, subtracted — so tilting the phone to
 * a new resting angle can't read as a shove, only a jerk can.
 *
 * Availability is not a given: motion events need a secure context (https or
 * localhost) everywhere, and iOS additionally gates them behind a one-time
 * `DeviceMotionEvent.requestPermission()` that must run inside a user gesture
 * — so this arms on the first tap/keypress, alongside the audio unlock.
 */
import type { Input } from "../core/Input";
import type { Haptics } from "./Haptics";

const STORAGE_KEY = "pinball-motion-nudge-v1";

/** Peak acceleration (m/s²) that counts as a shove rather than handling. */
const SHOVE_MS2 = 11;
/** One nudge per shove: a shake rings the accelerometer for a while after. */
const COOLDOWN_MS = 320;
/** Gravity tracker for the no-`acceleration` fallback (per-sample blend). */
const GRAVITY_LERP = 0.12;

export type MotionSample = { x: number; y: number; z: number };
export type NudgeDir = "left" | "right" | "up";

/** Does the platform expose device motion at all? (Desktop Chrome says yes and
 * then never fires — hence `MotionNudge.active`, which only latches on real
 * samples.) */
export function motionAvailable(): boolean {
  return typeof window !== "undefined" && typeof window.DeviceMotionEvent !== "undefined";
}

/** iOS: motion is gated behind a one-time permission prompt. */
function permissionGated(): boolean {
  return (
    motionAvailable() &&
    typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown }).requestPermission ===
      "function"
  );
}

export function loadMotionPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function saveMotionPref(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // best-effort
  }
}

/**
 * Device-frame acceleration → the nudge it reads as, in SCREEN terms, or null
 * for anything below the shove threshold. Pure, so the headless check can
 * assert the mapping without an accelerometer.
 *
 * `angle` is `screen.orientation.angle`: the device axes are welded to the
 * hardware, so a landscape screen needs them rotated back into screen space
 * (rotate by +angle — at 90° the device's top edge points screen-left, so
 * screen-right is −y and screen-up is +x).
 *
 * Directions follow the arrow keys and the swipe gesture: a shove one way
 * throws the ball that way. Toward the player is not a nudge, matching the
 * swipe rule that a downward flick isn't one.
 */
export function nudgeFromMotion(
  a: MotionSample,
  angle: number,
  threshold = SHOVE_MS2,
): NudgeDir | null {
  const th = (angle * Math.PI) / 180;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  const sx = a.x * cos - a.y * sin; // screen-lateral
  const sy = a.x * sin + a.y * cos; // screen-vertical
  // up-table = a shove away from the player: up the screen with the phone
  // upright, into the screen (−z) with it flat. Whichever reads stronger.
  const fwd = Math.max(sy, -a.z);
  if (Math.abs(sx) >= Math.max(fwd, threshold)) return sx > 0 ? "right" : "left";
  return fwd >= threshold ? "up" : null;
}

export class MotionNudge {
  /** True once real samples have arrived — the accelerometer is genuinely
   * there. Touch keeps its swipe-to-nudge until this latches, so a device
   * that only *claims* DeviceMotion never loses the gesture. */
  active = false;

  private enabled = false;
  private listening = false;
  private lastAt = 0;
  private gravity: MotionSample = { x: 0, y: 0, z: 0 };
  private haveGravity = false;

  constructor(
    private input: Input,
    private haptics: Haptics,
    /** Fires when `active` flips, so the caller can retire swipe-to-nudge. */
    private onActive: (active: boolean) => void = () => {},
  ) {}

  /**
   * Turn the feature on/off. Where a permission prompt is needed the call must
   * come from a user gesture (a settings tap, or the first-gesture arm below);
   * a denial leaves the feature off and the swipe gesture in charge.
   */
  async setEnabled(on: boolean): Promise<void> {
    this.enabled = on;
    if (!on) {
      this.stop();
      return;
    }
    if (this.listening || !motionAvailable()) return;
    if (permissionGated()) {
      try {
        const req = (
          DeviceMotionEvent as unknown as { requestPermission: () => Promise<string> }
        ).requestPermission;
        if ((await req()) !== "granted") return;
      } catch {
        return; // not in a gesture, or the user dismissed it — try again later
      }
      if (!this.enabled) return; // toggled back off while the prompt was up
    }
    window.addEventListener("devicemotion", this.onMotion);
    this.listening = true;
  }

  /**
   * Arm on the first user gesture (iOS can only prompt there). Harmless where
   * no permission is needed — setEnabled() has already attached by then.
   */
  armOnFirstGesture(): void {
    const arm = () => {
      window.removeEventListener("keydown", arm);
      window.removeEventListener("pointerdown", arm);
      if (this.enabled) void this.setEnabled(true);
    };
    window.addEventListener("keydown", arm);
    window.addEventListener("pointerdown", arm);
  }

  private stop(): void {
    if (this.listening) {
      window.removeEventListener("devicemotion", this.onMotion);
      this.listening = false;
    }
    this.haveGravity = false;
    if (this.active) {
      this.active = false;
      this.onActive(false);
    }
  }

  private onMotion = (e: DeviceMotionEvent): void => {
    const a = this.sample(e);
    if (!a) return;
    if (!this.active) {
      this.active = true;
      this.onActive(true);
    }
    const now = e.timeStamp || performance.now();
    if (now - this.lastAt < COOLDOWN_MS) return;
    const angle = screen.orientation?.angle ?? 0;
    const dir = nudgeFromMotion(a, angle);
    if (!dir) return;
    this.lastAt = now;
    this.input.fireNudge(dir);
    this.haptics.nudge();
  };

  /** Gravity-free acceleration, high-passing the with-gravity feed if needed. */
  private sample(e: DeviceMotionEvent): MotionSample | null {
    const a = e.acceleration;
    if (a && (a.x !== null || a.y !== null || a.z !== null))
      return { x: a.x ?? 0, y: a.y ?? 0, z: a.z ?? 0 };
    const g = e.accelerationIncludingGravity;
    if (!g || (g.x === null && g.y === null && g.z === null)) return null;
    const raw = { x: g.x ?? 0, y: g.y ?? 0, z: g.z ?? 0 };
    if (!this.haveGravity) {
      this.gravity = raw;
      this.haveGravity = true;
      return { x: 0, y: 0, z: 0 }; // first sample is all gravity, by definition
    }
    this.gravity = {
      x: this.gravity.x + (raw.x - this.gravity.x) * GRAVITY_LERP,
      y: this.gravity.y + (raw.y - this.gravity.y) * GRAVITY_LERP,
      z: this.gravity.z + (raw.z - this.gravity.z) * GRAVITY_LERP,
    };
    return {
      x: raw.x - this.gravity.x,
      y: raw.y - this.gravity.y,
      z: raw.z - this.gravity.z,
    };
  }

  dispose(): void {
    this.stop();
  }
}
