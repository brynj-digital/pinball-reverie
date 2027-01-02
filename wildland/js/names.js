// Made-up place names, in the manner of a northern coast.
import { rng } from "./noise.js";

const HEAD = ["Skar", "Hollin", "Orra", "Fenn", "Brae", "Stenn", "Ulla", "Tarra", "Grim", "Kettle", "Marr", "Hesk", "Aska", "Rona", "Vinna", "Lind", "Eider", "Corran", "Thorn", "Sula", "Harra", "Wether", "Ravens", "Birk"];
const ISLE = ["sey", "holm", "ay", "say", "vay"];
const HILL = ["Fell", "Pike", "Crag", "Scar", "Stack", "Knott"];
const LAKE = ["Water", "Tarn", "Mere", "Loch"];
const BURN = ["Beck", "Burn", "Gill", "Water"];

export function nameIsland(seed) {
  const r = rng(seed * 31 + 7), left = [...HEAD], pick = (a) => a[Math.floor(r() * a.length)], take = () => left.splice(Math.floor(r() * left.length), 1)[0];
  const join = (a, b) => (/[aeiou]$/.test(a) && /^[aeiou]/.test(b) ? a.slice(0, -1) + b : a + b);
  const call = (kind) => { const k = pick(kind), n = take() || "Long"; return k === "Loch" ? `Loch ${n}` : `${n} ${k}`; };
  return { isle: join(take(), pick(ISLE)), peak: call(HILL), lakes: Array.from({ length: 8 }, () => call(LAKE)), rivers: Array.from({ length: 12 }, () => call(BURN)) };
}
