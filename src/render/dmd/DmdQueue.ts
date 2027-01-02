import type { Cut } from "./cuts";
import type { DotMatrix } from "./DotMatrix";
import type { DmdScene } from "./DmdScene";

/**
 * Event → scene routing with priority interrupts (plan §5b): a queued scene
 * pre-empts the idle readout (and lower-priority scenes), then the idle
 * scene resumes. Game pushes scenes in response to EventBus events.
 */
export class DmdQueue {
  private current: { scene: DmdScene; priority: number } | null = null;
  /** A pushed scene is waiting to take the panel. */
  private arriving = false;
  /** The cut back out of a pushed scene is still running. */
  private leaving = false;
  /** One report is enough: an idle scene would repeat it every frame. */
  private failed = false;

  constructor(private idle: DmdScene) {}

  /**
   * True while a pushed scene, or the cut back out of one, is covering the
   * idle readout. Input bound to an idle scene (initials entry) must wait for
   * this to clear, or the player is answering a prompt they can't see.
   */
  get busy(): boolean {
    return this.current !== null || this.leaving;
  }

  setIdle(scene: DmdScene): void {
    this.idle = scene;
    scene.invalidate?.();
  }

  /** Show a scene if nothing more important is already playing. */
  push(scene: DmdScene, priority = 1): void {
    if (!this.current || priority >= this.current.priority) {
      if (this.current?.scene !== scene) this.arriving = true;
      this.current = { scene, priority };
    }
  }

  clear(): void {
    this.current = null;
    this.arriving = false;
    this.leaving = false;
    this.idle.invalidate?.();
  }

  update(dt: number, dmd: DotMatrix): void {
    if (this.arriving && this.current) {
      this.arriving = false;
      this.leaving = false;
      dmd.cut(cutOf(this.current.scene.enter));
    }
    if (this.current) {
      if (this.draw(this.current.scene, dt, dmd)) {
        dmd.cut(cutOf(this.current.scene.exit));
        this.current = null;
        this.leaving = true;
        this.idle.invalidate?.();
        this.draw(this.idle, 0, dmd);
      }
    } else this.draw(this.idle, dt, dmd);
    dmd.step(dt);
    if (!dmd.cutting) this.leaving = false;
  }

  /** A scene that throws is dropped: the frame loop must outlive any picture. */
  private draw(scene: DmdScene, dt: number, dmd: DotMatrix): boolean {
    try {
      return scene.update(dt, dmd);
    } catch (err) {
      if (!this.failed) console.error("display scene dropped", err);
      this.failed = true;
      return true;
    }
  }
}

const cutOf = (cut: Cut | undefined): Cut => cut ?? "wipe";
