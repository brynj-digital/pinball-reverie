import { loadBackglassBitmap } from "../render/svgImage";
import { fmtScore } from "../render/dmd/DmdScene";
import { HighScores } from "../game/HighScores";
import { CATALOGUE, TABLE_ORDER, type TableId } from "../table/catalogue";
import { loadBackglass } from "../table/assets";
import { touchAvailable } from "./TouchControls";

/** Abandoned browsing returns to plain attract after this long. */
const IDLE_CLOSE_S = 12;

// Swipe thresholds shared with TouchControls' nudge gesture: shorter is a
// tap, slower is a resting finger.
const SWIPE_MIN_PX = 34;
const SWIPE_MAX_MS = 500;

/**
 * Attract-mode table select (M10): the choice is made from the backglass
 * art — one lit backglass card per registered table, like walking the
 * arcade aisle. Game drives it from attract-phase input: flippers/arrows
 * (or a click) move the focus, plunger/start confirms — the current table
 * starts a game directly, another table persists the id and reloads, per
 * the table-swap-by-reload contract (see main.ts). Browsing itself never
 * reloads. The backglasses are fetched and painted the first time it opens.
 */
export class TableSelect {
  open = false;

  private root: HTMLDivElement;
  private cards = new Map<TableId, HTMLDivElement>();
  private hint: HTMLParagraphElement;
  private focused: TableId;
  private idleTimer: number | undefined;
  private switching = false;
  private swipeConsumed = false;

  constructor(
    private current: TableId,
    private onPlay: () => void,
    private onSwitch: (id: TableId) => void,
    private sfx: (name: "menuMove" | "menuConfirm") => void,
  ) {
    this.focused = current;
    this.root = document.createElement("div");
    this.root.className = "tablesel-overlay";
    this.root.style.display = "none";

    const title = document.createElement("h2");
    title.textContent = "SELECT TABLE";
    this.root.appendChild(title);

    const row = document.createElement("div");
    row.className = "tablesel-row";
    this.root.appendChild(row);

    for (const id of TABLE_ORDER) {
      const entry = CATALOGUE[id];
      const card = document.createElement("div");
      card.className = "tablesel-card";

      // the art's place is held until show() fills it
      const glass = document.createElement("div");
      glass.className = "tablesel-glass";

      const name = document.createElement("div");
      name.className = "tablesel-name";
      name.textContent = entry.name;
      const tag = document.createElement("div");
      tag.className = "tablesel-tag";
      tag.textContent = entry.tagline;
      const score = document.createElement("div");
      score.className = "tablesel-score";
      const top = new HighScores(entry.highScoreKey).top;
      score.textContent = top ? `HI  ${top.initials}  ${fmtScore(top.score)}` : "NO SCORES YET";
      card.append(glass, name, tag, score);

      card.onclick = () => {
        if (!this.open || this.switching) return;
        // a swipe ends with the browser synthesizing a click on whichever
        // card the finger lifted over — that lift must not focus/confirm
        if (this.swipeConsumed) {
          this.swipeConsumed = false;
          return;
        }
        if (this.focused === id) this.confirm();
        else this.focus(id);
      };
      this.cards.set(id, card);
      row.appendChild(card);
    }

    this.hint = document.createElement("p");
    this.hint.className = "tablesel-hint";
    this.root.appendChild(this.hint);

    this.attachSwipe();
    document.body.appendChild(this.root);
  }

  /**
   * Touch: a horizontal flick anywhere on the overlay cycles the focus,
   * carousel-style — swipe left pulls in the next table, right the previous.
   * Same thresholds as the nudge gesture; one cycle per gesture. No pointer
   * capture: card taps must keep targeting the cards.
   */
  private attachSwipe(): void {
    const gestures = new Map<number, { x: number; y: number; t: number; fired: boolean }>();
    this.root.addEventListener("pointerdown", (e) => {
      this.swipeConsumed = false;
      gestures.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), fired: false });
    });
    this.root.addEventListener("pointermove", (e) => {
      const g = gestures.get(e.pointerId);
      if (!g || g.fired || !this.open || this.switching) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.hypot(dx, dy) < SWIPE_MIN_PX) return;
      g.fired = true; // spend the gesture — slow or vertical never re-arms
      if (performance.now() - g.t > SWIPE_MAX_MS) return;
      if (Math.abs(dx) <= Math.abs(dy)) return;
      this.swipeConsumed = true; // eat the click this lift will synthesize
      this.cycle(dx < 0 ? 1 : -1);
    });
    const end = (e: PointerEvent) => gestures.delete(e.pointerId);
    this.root.addEventListener("pointerup", end);
    this.root.addEventListener("pointercancel", end);
  }

  /** Masters are 300×360; painted at 2× card size to stay crisp on any DPR. */
  private loadArt(): void {
    for (const [id, card] of this.cards) {
      const glass = card.querySelector(".tablesel-glass")!;
      if (glass.hasChildNodes()) continue; // a failed one is tried again next time
      loadBackglassBitmap(() => loadBackglass(id), 480, 576, (bmp) => glass.replaceChildren(bmp));
    }
  }

  show(): void {
    if (this.open) return;
    this.open = true;
    this.swipeConsumed = true; // the tap that opens the chooser must not pick a card as it lifts
    this.loadArt();
    this.focused = this.current; // always reopen on what's installed
    this.root.style.display = "flex"; // first: a hidden row cannot scroll to its card
    this.applyFocus("instant");
    this.hint.textContent = touchAvailable()
      ? "SWIPE OR TAP TO CHOOSE · TAP THE LIT TABLE TO PLAY"
      : "FLIPPERS CHOOSE · PLUNGER PLAYS · ESC BACKS OUT";
    this.sfx("menuMove");
    this.armIdleClose();
  }

  hide(): void {
    if (this.switching) return; // reload underway — don't blank the loading hint
    this.open = false;
    this.root.style.display = "none";
    if (this.idleTimer !== undefined) window.clearTimeout(this.idleTimer);
  }

  cycle(dir: -1 | 1): void {
    const next = TABLE_ORDER[(TABLE_ORDER.indexOf(this.focused) + dir + TABLE_ORDER.length) % TABLE_ORDER.length];
    this.focus(next);
  }

  /** Plunger/start on the focused card: play it, or switch the machine. */
  confirm(): void {
    if (this.switching) return;
    if (this.focused === this.current) {
      this.hide();
      this.onPlay();
      return;
    }
    this.switching = true;
    this.sfx("menuConfirm");
    this.hint.textContent = `LOADING ${CATALOGUE[this.focused].name.toUpperCase()}…`;
    this.onSwitch(this.focused);
  }

  private focus(id: TableId): void {
    if (id === this.focused) return;
    this.focused = id;
    this.applyFocus();
    this.sfx("menuMove");
    this.armIdleClose();
  }

  private applyFocus(behavior: ScrollBehavior = "smooth"): void {
    for (const [id, card] of this.cards) card.classList.toggle("focused", id === this.focused);
    // the row clips on narrow screens (no native scroll — it would fight
    // the swipe gesture), so keep the lit card centred in view ourselves
    this.cards.get(this.focused)?.scrollIntoView({ inline: "center", block: "nearest", behavior });
  }

  private armIdleClose(): void {
    if (this.idleTimer !== undefined) window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.hide(), IDLE_CLOSE_S * 1000);
  }
}
