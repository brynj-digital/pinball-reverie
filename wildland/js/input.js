// Keyboard, mouse, touch and gamepad, all turned into the same few numbers.
const KEYS = {
  KeyW: "ahead", ArrowUp: "ahead", KeyS: "back", ArrowDown: "back", KeyA: "left", KeyD: "right", ArrowLeft: "turnL", ArrowRight: "turnR",
  ShiftLeft: "run", ShiftRight: "run", Space: "up", KeyC: "down", KeyQ: "down", KeyE: "up", KeyZ: "closer",
};
const ONCE = { KeyF: "fly", KeyM: "menu", Escape: "menu", KeyP: "menu", KeyH: "hud", KeyT: "later", KeyG: "earlier", KeyN: "mute" };

export class Input {
  /** view: the picture. ui: { stick, knob, jump, sink } touch controls. */
  constructor(view, ui, onAction) {
    this.held = new Set(); this.look = [0, 0]; this.stick = [0, 0]; this.pad = [0, 0]; this.padHeld = {};
    this.sense = 1; this.on = false; this.onAction = onAction; this.view = view; this.locked = false; this.touched = false;
    this.pressUp = false; this.lastUnlock = 0;
    const stop = (this.stop = new AbortController()), on = (el, type, f, capture = false) => el.addEventListener(type, f, { signal: stop.signal, capture });

    on(window, "keydown", (e) => {
      if (e.target.closest?.("input, select, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
      const a = KEYS[e.code];
      if (ONCE[e.code] && !e.repeat) { if (onAction(ONCE[e.code])) e.preventDefault(); return; }
      if (!this.on || !a) return;
      if (a === "up" && !e.repeat) this.pressUp = true;
      this.held.add(a); e.preventDefault();
    });
    on(window, "keyup", (e) => { const a = KEYS[e.code]; if (a) this.held.delete(a); });
    on(window, "blur", () => this.release());

    on(window, "pointerdown", (e) => { this.last = e.pointerType; }, true);

    // Mouse: take the pointer if the page is allowed to, otherwise drag to look.
    let drag = null;
    on(view, "pointerdown", (e) => {
      if (!this.on) return;
      if (e.pointerType === "mouse") { drag = e.pointerId; try { view.setPointerCapture(e.pointerId); } catch { /* the press has already ended */ } this.grab(); }
    });
    on(window, "pointerup", (e) => { if (e.pointerId === drag) drag = null; });
    on(window, "pointercancel", (e) => { if (e.pointerId === drag) drag = null; });
    on(window, "pointermove", (e) => {
      if (!this.on || e.pointerType !== "mouse" || !(this.locked || e.pointerId === drag)) return;
      // Some browsers report one wild jump as the pointer is taken.
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      const k = this.locked ? 0.0021 : 0.0042; this.look[0] -= e.movementX * k * this.sense; this.look[1] -= e.movementY * k * this.sense;
    });
    on(view, "contextmenu", (e) => e.preventDefault());
    on(document, "pointerlockchange", () => {
      const was = this.locked; this.locked = document.pointerLockElement === view;
      if (was && !this.locked) { this.lastUnlock = performance.now(); if (this.on) onAction("unlocked"); }
    });

    // Touch: the left thumb walks, the right thumb looks.
    let walk = null, turn = null;
    const show = (x, y) => { ui.stick.style.transform = `translate(${x}px, ${y}px)`; ui.stick.dataset.on = "1"; };
    const knob = (x, y) => { ui.knob.style.transform = `translate(${x}px, ${y}px)`; };
    on(view, "pointerdown", (e) => {
      if (e.pointerType === "mouse" || !this.on) return;
      if (!this.touched) { this.touched = true; onAction("touch"); }
      e.preventDefault(); try { view.setPointerCapture(e.pointerId); } catch { /* as above */ }
      if (e.clientX < innerWidth * 0.45 && !walk) { walk = { id: e.pointerId, x: e.clientX, y: e.clientY }; show(e.clientX, e.clientY); knob(0, 0); }
      else if (!turn) turn = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(view, "pointermove", (e) => {
      if (walk && e.pointerId === walk.id) {
        let x = (e.clientX - walk.x) / 52, y = (e.clientY - walk.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
        knob(x * 52, y * 52); this.stick = [x, -y, l];
      } else if (turn && e.pointerId === turn.id) {
        this.look[0] -= (e.clientX - turn.x) * 0.0062 * this.sense; this.look[1] -= (e.clientY - turn.y) * 0.0055 * this.sense; turn.x = e.clientX; turn.y = e.clientY;
      }
    });
    const lift = (e) => { if (walk && e.pointerId === walk.id) { walk = null; this.stick = [0, 0]; delete ui.stick.dataset.on; } else if (turn && e.pointerId === turn.id) turn = null; };
    on(window, "pointerup", lift); on(window, "pointercancel", lift);
    const hold = (el, a) => {
      on(el, "pointerdown", (e) => { e.preventDefault(); if (!this.on) return; if (a === "up") this.pressUp = true; this.held.add(a); });
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) on(el, t, () => this.held.delete(a));
    };
    hold(ui.jump, "up"); hold(ui.sink, "down");
  }
  end() { this.stop.abort(); this.free(); }
  grab() {
    if (this.locked || (this.last ? this.last !== "mouse" : !matchMedia("(pointer: fine)").matches) || !this.view.requestPointerLock || performance.now() - this.lastUnlock < 1300) return;
    try { const p = this.view.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch { /* dragging still works */ }
  }
  free() { if (document.pointerLockElement) document.exitPointerLock(); }
  release() { this.held.clear(); this.pressUp = false; }

  /** What is being asked for now. Call once a frame. */
  sample(dt) {
    const h = this.held, o = { x: 0, y: 0, up: h.has("up"), down: h.has("down"), run: h.has("run"), jump: this.pressUp, closer: h.has("closer"), yaw: this.look[0], pitch: this.look[1] };
    this.look = [0, 0]; this.pressUp = false;
    o.x = (h.has("right") ? 1 : 0) - (h.has("left") ? 1 : 0); o.y = (h.has("ahead") ? 1 : 0) - (h.has("back") ? 1 : 0);
    o.yaw += ((h.has("turnL") ? 1 : 0) - (h.has("turnR") ? 1 : 0)) * dt * 1.7;
    if (this.stick[0] || this.stick[1]) { o.x = this.stick[0]; o.y = this.stick[1]; if (this.stick[2] > 1.5) o.run = true; }
    const pad = [...(navigator.getGamepads?.() || [])].find((p) => p && p.mapping === "standard");
    if (pad) {
      const dead = (v) => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86, a = pad.axes.map(dead), b = (i) => !!pad.buttons[i]?.pressed;
      if (this.on) {
        if (a[0] || a[1]) { o.x = a[0]; o.y = -a[1]; }
        o.yaw -= a[2] * Math.abs(a[2]) * dt * 3.2 * this.sense; o.pitch -= a[3] * Math.abs(a[3]) * dt * 2.3 * this.sense;
        o.up ||= b(0); o.down ||= b(1); o.run ||= b(10) || b(6) || b(7);
      }
      for (const [i, act] of [[0, "up"], [3, "fly"], [9, "menu"]]) { const now = b(i); if (now && !this.padHeld[i]) { if (act === "up") o.jump = true; else this.onAction(act); } this.padHeld[i] = now; }
    }
    return o;
  }
}
