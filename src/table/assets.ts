/**
 * Per-table browser assets (Vite ?raw imports — this module must stay out of
 * the Node scripts; specs.ts is the Node-safe half of the registry).
 *
 * The playfield SVG is both physics source (→ SvgCollision) and art (the
 * renderer rasterizes the same text at display scale): one file, both jobs.
 * It is a table's biggest asset, so each one is its own chunk, fetched at
 * boot for the chosen table only (`loadPlayfield`); the PWA still precaches
 * all of them for offline play. Backglasses work the same way, but are
 * fetched when one is about to be shown (`loadBackglass`).
 * DMD scenes are also fetched at boot for the chosen table only: a book of
 * scenes in code and its SVG sprite sheet (`loadDmdBook`), baked to dots once
 * (plan §5c) and never drawn as live SVG on the grid.
 */
import { CATALOGUE, type TableId } from "./catalogue";
import type { TableSpec } from "./specs";
import type { SceneBook } from "../render/dmd/book";
import type { BookLoad } from "../render/dmd/SceneLibrary";

/** A draft may not have all its files yet: one that is not there fails like one
 * that did not download, and the game plays on without it. */
const fetched = <T>(files: Record<string, () => Promise<T>>, path: string): Promise<T> =>
  files[path]?.() ?? Promise.reject(new Error(`no file ${path}`));

const SHEETS = import.meta.glob<string>("../../design/dmd-scenes/*.svg", { query: "?raw", import: "default" });
const BOOKS = import.meta.glob<SceneBook>("../render/dmd/scenes/*.ts", { import: "default" });

/** Fetch one table's display scenes and their sprite sheet (own chunks). */
export function loadDmdBook(id: TableId): BookLoad {
  return [fetched(BOOKS, `../render/dmd/scenes/${id}.ts`), fetched(SHEETS, `../../design/dmd-scenes/${id}.svg`)];
}

const SPECS = import.meta.glob<TableSpec>("./defs/*.ts", { import: "default" });

/** Fetch one table's geometry, scoring and rules (their own chunk). */
export function loadSpec(id: TableId): Promise<TableSpec> {
  return fetched(SPECS, `./defs/${id}.ts`);
}

const PLAYFIELDS = import.meta.glob<string>("../../design/tables/*/playfield.svg", {
  query: "?raw",
  import: "default",
});

/** Fetch one table's playfield master (its own chunk). */
export function loadPlayfield(id: TableId): Promise<string> {
  return fetched(PLAYFIELDS, `../../design/tables/${id}/playfield.svg`);
}

const BACKGLASSES = import.meta.glob<string>("../../design/tables/*/backglass.svg", {
  query: "?raw",
  import: "default",
});

const BARE_GLASS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 360" width="300" height="360"/>';

/** Fetch one table's backglass master (its own chunk, kept once loaded). A
 * draft whose backglass is still to be painted shows bare glass. */
export function loadBackglass(id: TableId): Promise<string> {
  const path = `../../design/tables/${id}/backglass.svg`;
  if (CATALOGUE[id].draft && !BACKGLASSES[path]) return Promise.resolve(BARE_GLASS);
  return fetched(BACKGLASSES, path);
}
