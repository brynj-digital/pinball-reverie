import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// GitHub Pages serves a project site from a subpath
// (https://brynj-digital.github.io/pinball-reverie/), so assets must be
// referenced relative to that base. Dev stays at "/", but preview must match
// the build base — it serves dist/ as-is, with the base already baked into
// the HTML's asset URLs.
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/pinball-reverie/" : "/",
  // Keep the browser floor Vite 6 used. Vite 8 defaults to Chrome 111 and
  // iOS 16.4, and installed copies update themselves, so a phone below that
  // would be moved to a bundle it cannot parse. Raise this on purpose only.
  build: { target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"] },
  plugins: [
    // Installable PWA: manifest + Workbox service worker, both scoped under
    // the Pages base. `display: fullscreen` is the point — launched from the
    // home screen there is no browser chrome (iOS downgrades to standalone).
    // Everything is a static asset, so precaching the whole build makes the
    // game fully playable offline, including the lazy three.js chunk.
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/apple-touch-icon.png"],
      manifest: {
        name: "Pinball Reverie",
        short_name: "Pinball",
        description:
          "Retro pinball in the spirit of the classics — nine tables, real physics, DMD and chiptunes.",
        display: "fullscreen",
        background_color: "#0c0d14",
        theme_color: "#0c0d14",
        icons: [
          { src: "icons/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/pwa-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
      },
    }),
  ],
}));
