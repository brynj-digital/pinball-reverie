/**
 * Headless browser smoke test for the touch overlay + portrait layout (the one
 * part simcheck/soak can't reach — it needs a DOM, pointer events and a real
 * viewport). Boots the Vite dev server in-process, drives it with Playwright
 * Chromium, and asserts:
 *   - Auto enablement: overlay hidden on a non-touch context, shown on a touch
 *     context (game reads navigator.maxTouchPoints / pointer:coarse).
 *   - The three zones exist with sane geometry (flippers = the FULL left/right
 *     halves, plunger in the bottom corner over them).
 *   - Touch actually reaches Input: holding a flipper zone sets its `active`
 *     state and a flipper tap in attract opens the table browser.
 *   - The plunger zone is live in attract (holding it starts the game) and while
 *     the ball rests in the lane, inert after launch, and the charge meter
 *     shows while pulling.
 *   - Portrait reflow renders and no console/page errors fire in either layout.
 * Screenshots land in the OS temp dir; their paths print at the end.
 *
 * Run with `npm run verify:touch`. Needs Playwright's Chromium
 * (`npx playwright install chromium`) — the system libs work on WSL2/most
 * Linux without `install-deps`.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer, type ViteDevServer } from "vite";
import { chromium, type Browser, type BrowserContext } from "playwright";
import { nudgeFromMotion } from "../src/ui/MotionNudge";

let failures = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

// ── shake-to-nudge mapping (pure, no browser needed) ────────────────────────
// Device axes are welded to the hardware: +x out the right edge, +y out the
// top edge, +z out of the screen. `nudgeFromMotion` rotates them into screen
// space by the orientation angle, so a shove reads the same way whichever way
// the phone is held.
{
  const shove = (x: number, y: number, z = 0) => ({ x, y, z });
  check("gentle handling is not a nudge", nudgeFromMotion(shove(4, 2, 1), 0) === null);
  check("hard shove right → right", nudgeFromMotion(shove(14, 1), 0) === "right");
  check("hard shove left → left", nudgeFromMotion(shove(-14, 1), 0) === "left");
  check("shove up the screen → up", nudgeFromMotion(shove(1, 14), 0) === "up");
  check("shove away from the player (−z) → up", nudgeFromMotion(shove(1, 0, -14), 0) === "up");
  check("shove toward the player (+z) is not a nudge", nudgeFromMotion(shove(1, 0, 14), 0) === null);
  // landscape (angle 90): the device's top edge points screen-LEFT, so a shove
  // along device −y is a shove to the player's right
  check("landscape right shove → right", nudgeFromMotion(shove(0, -14), 90) === "right");
  check("landscape up shove → up", nudgeFromMotion(shove(14, 0), 90) === "up");
  check("upside-down portrait mirrors x", nudgeFromMotion(shove(14, 0), 180) === "left");
}

const shots = mkdtempSync(join(tmpdir(), "pinball-touch-"));

// tsx compiles this file with esbuild's keepNames, which injects `__name(...)`
// calls into the arrow bodies we hand to page.evaluate — but that helper isn't
// defined in the browser. Shim it as an identity global before any page runs.
async function withShim(ctx: BrowserContext): Promise<BrowserContext> {
  await ctx.addInitScript(() => {
    // @ts-expect-error — runtime shim, not typed on window
    globalThis.__name ||= (fn: unknown) => fn;
  });
  return ctx;
}

let server: ViteDevServer | undefined;
let browser: Browser | undefined;
try {
  server = await createServer({ server: { port: 0 }, logLevel: "warn" });
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error("vite did not report a local URL");
  browser = await chromium.launch();

  // ── non-touch: Auto must keep the overlay OFF ──────────────────────────────
  {
    const ctx = await withShim(await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: false }));
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const shown = await page.evaluate(() => {
      const o = document.querySelector<HTMLElement>(".touch-overlay");
      return !!o && getComputedStyle(o).display !== "none";
    });
    check("non-touch device hides the overlay (Auto off)", !shown);
    await ctx.close();
  }

  // ── touch portrait: overlay on, zones sane, no errors ──────────────────────
  {
    const errs: string[] = [];
    const ctx = await withShim(await browser.newContext({
      viewport: { width: 430, height: 920 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
    }));
    const page = await ctx.newPage();
    page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);

    const info = await page.evaluate(() => {
      const o = document.querySelector<HTMLElement>(".touch-overlay");
      const rect = (sel: string) => {
        const el = document.querySelector(sel);
        return el ? el.getBoundingClientRect() : null;
      };
      return {
        shown: !!o && getComputedStyle(o).display !== "none",
        mtp: navigator.maxTouchPoints,
        left: rect(".touch-flipper-left"),
        right: rect(".touch-flipper-right"),
        plunger: rect(".touch-plunger"),
        plungerInert: getComputedStyle(document.querySelector(".touch-plunger")!).pointerEvents === "none",
        vh: window.innerHeight,
        vw: window.innerWidth,
      };
    });
    check("touch device shows the overlay (Auto on)", info.shown, `maxTouchPoints=${info.mtp}`);
    check("all three zones present", !!(info.left && info.right && info.plunger));
    if (info.left && info.right && info.plunger) {
      check(
        "flipper zones cover the full screen height",
        info.left.top < 2 &&
          info.left.bottom >= info.vh - 2 &&
          info.right.top < 2 &&
          info.right.bottom >= info.vh - 2,
      );
      check(
        "flipper zones split the screen left/right",
        info.left.left < 2 &&
          Math.abs(info.left.right - info.vw / 2) <= 2 &&
          Math.abs(info.right.left - info.vw / 2) <= 2 &&
          info.right.right >= info.vw - 2,
      );
      check(
        "plunger zone is bottom-right",
        info.plunger.right >= info.vw - 2 && info.plunger.bottom >= info.vh - 2,
      );
      check("plunger zone is live in attract (it starts the game)", !info.plungerInert);
    }

    // holding a flipper zone sets its state (pointerdown handler ran → Input
    // driven). The class carries no chrome now — it's purely this hook.
    const active = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(".touch-flipper-left")!;
      const r = el.getBoundingClientRect();
      const opts = { pointerId: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true };
      el.dispatchEvent(new PointerEvent("pointerdown", opts));
      const lit = el.classList.contains("active");
      el.dispatchEvent(new PointerEvent("pointerup", opts));
      return lit;
    });
    check("holding a flipper zone marks it active", active);

    // a flipper tap in attract opens the table browser → the tap reached Game
    // (the plunger corner starts a game; the rest of the screen browses)
    await page.touchscreen.tap(info.vw * 0.25, info.vh * 0.8);
    await page.waitForTimeout(700);
    const browserOpen = await page.evaluate(() => {
      const o = document.querySelector<HTMLElement>(".tablesel-overlay");
      return !!o && getComputedStyle(o).display !== "none";
    });
    check("flipper tap in attract reaches Input (opens table browser)", browserOpen);

    // ── shake-to-nudge, end to end ──────────────────────────────────────────
    // With the table browser up, a nudge cycles the focused card — the one
    // DOM-observable effect of fireNudge outside play. Synthetic devicemotion
    // events stand in for the accelerometer (headless has none).
    const shaken = await page.evaluate(async () => {
      const name = () =>
        document.querySelector(".tablesel-card.focused .tablesel-name")?.textContent ?? "";
      const before = name();
      const shake = (x: number, y: number) =>
        window.dispatchEvent(
          new DeviceMotionEvent("devicemotion", {
            acceleration: { x, y, z: 0 },
            accelerationIncludingGravity: { x, y, z: -9.8 },
            interval: 16,
          }),
        );
      shake(16, 0); // hard shove right
      await new Promise((res) => setTimeout(res, 120));
      const afterOne = name();
      shake(16, 0); // inside the cooldown — must be swallowed
      await new Promise((res) => setTimeout(res, 120));
      const afterTwo = name();
      shake(2, 1); // below the shove threshold — never a nudge
      await new Promise((res) => setTimeout(res, 120));
      return { before, afterOne, afterTwo, afterWeak: name() };
    });
    check("a shake reaches Input (cycles the table browser)", shaken.afterOne !== shaken.before);
    check("a second shake inside the cooldown is swallowed", shaken.afterTwo === shaken.afterOne);
    check("handling below the threshold never nudges", shaken.afterWeak === shaken.afterTwo);

    // ── plunger-zone gating: captures only while the ball is at the plunger ──
    // The shake above moved the focus onto a different table (confirming that
    // one reloads instead of starting) — close and reopen the browser, which
    // always reopens on the installed table.
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    await page.touchscreen.tap(info.vw * 0.25, info.vh * 0.8);
    await page.waitForTimeout(700);

    // Tap the focused (installed) card to start; the ball spawns on the
    // plunger, so the zone must go live. Synthetic events with an explicit
    // hold (like the flipper check above) — the plunger has no sub-frame tap
    // latch, so a real tap's timing would be luck.
    await page.click(".tablesel-card.focused");
    await page.waitForTimeout(900);
    const gate = await page.evaluate(async () => {
      const z = document.querySelector<HTMLElement>(".touch-plunger")!;
      const r = z.getBoundingClientRect();
      const opts = {
        pointerId: 1, // Chromium's always-live mouse pointer — any other id
        // makes the handler's setPointerCapture throw on synthetic events
        clientX: r.x + r.width / 2,
        clientY: r.y + r.height / 2,
        bubbles: true,
      };
      const activeInLane = getComputedStyle(z).pointerEvents !== "none";
      // full charge → release launches the ball up the lane; sample the DOM
      // charge meter mid-pull (it must show in both renderers now)
      z.dispatchEvent(new PointerEvent("pointerdown", opts));
      await new Promise((res) => setTimeout(res, 900));
      const m = document.querySelector<HTMLElement>(".plunger-meter");
      const fill = m?.querySelector<HTMLElement>(".plunger-meter-fill");
      const meterShown = !!m && getComputedStyle(m).display !== "none";
      // scaleY lands in the computed matrix's `d` term: matrix(a, b, c, d, …)
      const d = Number(
        getComputedStyle(fill!).transform.match(/matrix\(([^)]+)\)/)?.[1].split(",")[3] ?? 0,
      );
      const meterFilled = d > 0.05;
      z.dispatchEvent(new PointerEvent("pointerup", opts));
      // once the ball leaves the lane the zone must go inert, and the corner
      // must hit-test through to the right flipper underneath
      for (let i = 0; i < 40; i++) {
        await new Promise((res) => setTimeout(res, 100));
        if (getComputedStyle(z).pointerEvents === "none") {
          const under = document.elementFromPoint(opts.clientX, opts.clientY);
          const meterHidden = getComputedStyle(m!).display === "none";
          return {
            activeInLane,
            meterShown,
            meterFilled,
            meterHidden,
            wentInert: true,
            fellThrough: !!under?.classList.contains("touch-flipper-right"),
          };
        }
      }
      return { activeInLane, meterShown, meterFilled, meterHidden: false, wentInert: false, fellThrough: false };
    });
    check("plunger zone captures while the ball rests in the lane", gate.activeInLane);
    check("charge meter shows while the spring is pulled", gate.meterShown && gate.meterFilled);
    check("charge meter hides after the launch", gate.meterHidden);
    check("plunger zone goes inert once the ball leaves the lane", gate.wentInert);
    check("inert corner falls through to the right flipper", gate.fellThrough);

    await page.screenshot({ path: join(shots, "portrait.png") });
    check("no console/page errors in portrait", errs.length === 0, errs.slice(0, 3).join(" | "));
    await ctx.close();
  }

  // ── touch landscape: overlay on, layout unchanged, no errors ───────────────
  {
    const errs: string[] = [];
    const ctx = await withShim(await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true }));
    const page = await ctx.newPage();
    page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(e.message));
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const shown = await page.evaluate(() => {
      const o = document.querySelector<HTMLElement>(".touch-overlay");
      return !!o && getComputedStyle(o).display !== "none";
    });
    check("overlay present in landscape", shown);
    await page.screenshot({ path: join(shots, "landscape.png") });
    check("no console/page errors in landscape", errs.length === 0, errs.slice(0, 3).join(" | "));
    await ctx.close();
  }

  // ── the opening tap mid-screen, where the cards appear ─────────────────────
  {
    const ctx = await withShim(await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }));
    await ctx.addInitScript(() => localStorage.setItem("pinball-table-v1", "summit"));
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await page.touchscreen.tap(150, 450);
    await page.waitForTimeout(600);
    const lit = await page.evaluate(() => {
      const r = document.querySelector(".tablesel-card.focused")?.getBoundingClientRect();
      return {
        name: document.querySelector(".tablesel-card.focused .tablesel-name")?.textContent ?? "",
        inView: !!r && r.width > 0 && r.left >= 0 && r.right <= window.innerWidth,
      };
    });
    check("the tap that opens the table browser picks no card", lit.name.toUpperCase() === "SUMMIT" && lit.inView, JSON.stringify(lit));
    await ctx.close();
  }
} catch (e) {
  check("verify-touch ran without throwing", false, String(e).split("\n")[0]);
} finally {
  await browser?.close();
  await server?.close();
}

console.log(`\nscreenshots: ${shots}`);
console.log(failures === 0 ? "verify:touch: all checks passed" : `verify:touch: ${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
