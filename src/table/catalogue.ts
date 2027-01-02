/**
 * What the game needs to know about the tables that are not being played:
 * enough to list them, and no more. The browser imports this file and fetches
 * the one TableSpec it wants (`loadSpec` in assets.ts); the Node scripts take
 * every spec at once from specs.ts.
 */
export type TableId =
  | "moondial"
  | "tidebreaker"
  | "midway"
  | "nightmail"
  | "smallhours"
  | "sump"
  | "glasshouse"
  | "summit"
  | "thunderhead"
  | "sandglass"
  | "ghostlight"
  | "firstbatch"
  | "orchestrion";

export interface TableEntry {
  id: TableId;
  name: string;
  /** Attract-scene subtitle. */
  tagline: string;
  /** localStorage key: each table keeps its own high-score list. */
  highScoreKey: string;
  /** Still being built: only on offer where DRAFTS is on. */
  draft?: boolean;
}

/** Every table there is. The scripts run them all; players get OFFERED. */
export const TABLE_ORDER: TableId[] = [
  "moondial",
  "tidebreaker",
  "midway",
  "nightmail",
  "smallhours",
  "sump",
  "glasshouse",
  "summit",
  "thunderhead",
  "sandglass",
  "ghostlight",
  "firstbatch",
  "orchestrion",
];

const entry = (id: TableId, name: string, tagline: string, highScoreKey = `pinball-highscores-${id}-v1`): TableEntry => ({
  id, name, tagline, highScoreKey,
});

export const CATALOGUE: Record<TableId, TableEntry> = {
  // pre-M10 key, kept so existing players' scores survive the multi-table move
  moondial: entry("moondial", "MOONDIAL", "A NIGHT OBSERVATORY", "pinball-highscores-v2"),
  tidebreaker: entry("tidebreaker", "TIDEBREAKER", "AN ABYSSAL SALVAGE"),
  midway: entry("midway", "MIDNIGHT MIDWAY", "RIDE EVERYTHING"),
  nightmail: entry("nightmail", "THE NIGHT MAIL", "RACING THE DAWN"),
  smallhours: entry("smallhours", "SMALL HOURS", "ON AIR TILL DAWN"),
  sump: entry("sump", "THE SUMP", "UNDER THE CITY"),
  glasshouse: entry("glasshouse", "GLASSHOUSE", "THE NIGHT SHIFT BLOOMS"),
  summit: entry("summit", "SUMMIT", "THE LAST CAR UP"),
  thunderhead: entry("thunderhead", "THUNDERHEAD", "HOLDING STATION"),
  sandglass: { ...entry("sandglass", "THE SANDGLASS", "WHICH WAY IS UP"), draft: true },
  ghostlight: { ...entry("ghostlight", "GHOST LIGHT", "NOBODY IN. CURTAIN UP."), draft: true },
  firstbatch: { ...entry("firstbatch", "FIRST BATCH", "FOUR IN THE MORNING"), draft: true },
  orchestrion: { ...entry("orchestrion", "THE ORCHESTRION", "IT NEEDS A TUNE. YOURS WILL DO."), draft: true },
};

/** Drafts are played on the dev server, or in a build made with VITE_DRAFTS=1;
 * VITE_DRAFTS=only offers nothing else, to have them tried (the env is missing
 * in the Node scripts, which do not ask). */
const DRAFTS = import.meta.env?.VITE_DRAFTS ?? (import.meta.env?.DEV ? "1" : undefined);

/** The tables a player can choose, the first one to begin with. */
export const OFFERED: TableId[] = TABLE_ORDER.filter((id) => (CATALOGUE[id].draft ? DRAFTS : DRAFTS !== "only"));

const TABLE_KEY = "pinball-table-v1";

/** Persisted outside Tuning, like the render mode: a machine choice, not feel. */
export function loadTableId(): TableId {
  try {
    const raw = localStorage.getItem(TABLE_KEY);
    // 2026-07-17: table 5 renamed Night Waves -> Small Hours (id smallhours)
    if (raw === "nightwaves") {
      saveTableId("smallhours");
      return "smallhours";
    }
    if (OFFERED.includes(raw as TableId)) return raw as TableId;
  } catch {
    // storage unavailable
  }
  return OFFERED[0];
}

export function saveTableId(id: TableId): void {
  try {
    localStorage.setItem(TABLE_KEY, id);
  } catch {
    // storage unavailable: the choice just won't persist
  }
}
