/**
 * The spring-power readout (style guide §8). Renderer-agnostic DOM chrome, not
 * a canvas HUD element: the 2D renderer used to draw this bar in its bottom-
 * right corner, which meant it vanished entirely in 3D and sat under the
 * player's thumb on touch — the same corner the plunger drag zone occupies.
 * As a fixed DOM element beside the canvas it looks identical in both modes.
 *
 * Like the touch overlay it lives inside the canvas's parent (#app), so it
 * survives Game.applyRenderMode's canvas swap.
 */
export class PlungerMeter {
  private root: HTMLDivElement;
  private fill: HTMLDivElement;
  /** Last value written to the DOM, quantized — skips no-op style writes. */
  private shown = -1;

  constructor(container: HTMLElement, plungerSide: "left" | "right" = "right") {
    this.root = document.createElement("div");
    this.root.className = "plunger-meter";
    if (plungerSide === "left") {
      this.root.style.right = "auto";
      this.root.style.left = "14px";
    }
    this.fill = document.createElement("div");
    this.fill.className = "plunger-meter-fill";
    this.root.appendChild(this.fill);
    container.appendChild(this.root);
  }

  /** Charge 0..1; 0 hides the meter (nothing sits on the table at rest). */
  set(charge: number): void {
    const q = Math.round(Math.max(0, Math.min(1, charge)) * 100);
    if (q === this.shown) return;
    if (this.shown <= 0 || q === 0) this.root.style.display = q > 0 ? "block" : "none";
    this.shown = q;
    if (q > 0) this.fill.style.transform = `scaleY(${q / 100})`;
  }
}
