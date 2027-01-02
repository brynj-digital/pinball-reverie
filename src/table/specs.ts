import { TABLE_ORDER, type TableEntry, type TableId } from "./catalogue";
import type { TableGeometry } from "./geometry";
import type { TableLogic, TableLogicCtx } from "../game/TableLogic";
import { MOONDIAL_SPEC } from "./defs/moondial";
import { TIDEBREAKER_SPEC } from "./defs/tidebreaker";
import { MIDWAY_SPEC } from "./defs/midway";
import { NIGHTMAIL_SPEC } from "./defs/nightmail";
import { SMALLHOURS_SPEC } from "./defs/smallhours";
import { SUMP_SPEC } from "./defs/sump";
import { GLASSHOUSE_SPEC } from "./defs/glasshouse";
import { SUMMIT_SPEC } from "./defs/summit";
import { THUNDERHEAD_SPEC } from "./defs/thunderhead";
import { SANDGLASS_SPEC } from "./defs/sandglass";
import { GHOSTLIGHT_SPEC } from "./defs/ghostlight";
import { FIRSTBATCH_SPEC } from "./defs/firstbatch";
import { ORCHESTRION_SPEC } from "./defs/orchestrion";

export { TABLE_ORDER, type TableId };

/** Scoring values every table's rules JSON must carry (Scoring.ts reads these). */
export interface ScoringRules {
  points: {
    bumper: number;
    sling: number;
    rollover: number;
    spinnerTick: number;
    target: number;
    bankComplete: number;
    orbit: number;
  };
  bonusUnits: { rollover: number; target: number; spinnerTick: number };
}

/**
 * Everything the engine needs to run one table (Node-safe: no DOM, no Vite
 * asset imports — raw SVG/scene text lives in src/table/assets.ts, browser
 * only). Each defs/<id>.ts exports one; the scripts get them all from
 * TABLE_SPECS and the game fetches just its own (`loadSpec` in assets.ts), so
 * simcheck/soak exercise exactly what ships. A new table is listed in
 * catalogue.ts and registered here.
 */
export interface TableSpec extends TableEntry {
  geometry: TableGeometry;
  scoring: ScoringRules;
  createLogic(ctx: TableLogicCtx): TableLogic;
  /** Attract-reel rules-teaser cards (DMD pass): [line1, line2] pages. */
  attractTips?: string[][];
  /**
   * Renderer theming that can't live in the SVG (3D materials). Wall art
   * colors themselves are per-table IN the SVG (STYLE-GUIDE §2); these keep
   * the 3D rail materials in step. Elevated wireforms stay chrome on every
   * table — the material split is the layer cue. `rampGlass3d` tints the
   * translucent bed between the wires and must match the SVG's
   * art-rails-elevated wash (STYLE-GUIDE §2). `accent`/`accentDeep` are the
   * table's element-lamp pair (STYLE-GUIDE §7, a neon-400/600 token pair) —
   * sling lamps, drop-target plastic and lane lamps in BOTH renderers draw
   * from them. `bumper`/`bumperDeep` colour the pop-bumper caps; a table that
   * leaves them out gets the default cyan pair.
   */
  theme: {
    rail3d: number;
    rail3dElevated: number;
    rampGlass3d: number;
    accent: number;
    accentDeep: number;
    bumper?: number;
    bumperDeep?: number;
  };
}

export const TABLE_SPECS: Record<TableId, TableSpec> = {
  moondial: MOONDIAL_SPEC,
  tidebreaker: TIDEBREAKER_SPEC,
  midway: MIDWAY_SPEC,
  nightmail: NIGHTMAIL_SPEC,
  smallhours: SMALLHOURS_SPEC,
  sump: SUMP_SPEC,
  glasshouse: GLASSHOUSE_SPEC,
  summit: SUMMIT_SPEC,
  thunderhead: THUNDERHEAD_SPEC,
  sandglass: SANDGLASS_SPEC,
  ghostlight: GHOSTLIGHT_SPEC,
  firstbatch: FIRSTBATCH_SPEC,
  orchestrion: ORCHESTRION_SPEC,
};
