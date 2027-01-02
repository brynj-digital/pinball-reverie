/*
 * Rasterize the icon masters to the PNG set the PWA manifest, iOS home
 * screen and browser tab need, into public/icons/, and copy the favicon
 * master through as an SVG icon. Run via `npm run icons` after any edit to a
 * master; outputs are checked in.
 *
 * Two masters, one mark: design/app-icon.svg is the painted, full-bleed
 * maskable install icon; design/favicon.svg is the same ball and flippers
 * redrawn bolder, because the install icon's detail turns to mush at 16 px.
 */
import { chromium } from "playwright";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const outDir = resolve(root, "public/icons");
const appIcon = resolve(root, "design/app-icon.svg");
const favicon = resolve(root, "design/favicon.svg");

// The app-icon master serves every install slot: full-bleed background,
// content inside the maskable safe circle. The 512 doubles as "any" and
// "maskable" purposes. The favicon master serves the tab.
const targets = [
  { name: "pwa-192.png", size: 192, master: appIcon },
  { name: "pwa-512.png", size: 512, master: appIcon },
  { name: "apple-touch-icon.png", size: 180, master: appIcon },
  { name: "favicon-32.png", size: 32, master: favicon },
  { name: "favicon-16.png", size: 16, master: favicon },
];

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
for (const { name, size, master } of targets) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${readFileSync(master, "utf8")}`,
  );
  // The favicon has round corners: without this they come out white, which
  // shows on a dark tab. The app icon is painted to its edges, so stays opaque.
  const omitBackground = master === favicon;
  writeFileSync(resolve(outDir, name), await page.screenshot({ omitBackground }));
  await page.close();
  console.log(`icons: wrote ${name} (${size}×${size})`);
}
await browser.close();

// Browsers that take an SVG tab icon get the master itself — it stays crisp
// on any DPR, and the PNGs above are the fallback.
copyFileSync(favicon, resolve(outDir, "favicon.svg"));
console.log("icons: wrote favicon.svg");
