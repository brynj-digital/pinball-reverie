// Ties everything together: making an island, the cover, the walk and the menu.
import { Engine, QUALITY } from "./engine.js";
import { Shadows } from "./shadows.js";
import { Flora } from "./flora.js";
import { Grass } from "./grass.js";
import { Water } from "./water.js";
import { Birds } from "./birds.js";
import { Player } from "./player.js";
import { Input } from "./input.js";
import { Sound } from "./sound.js";
import { nameIsland } from "./names.js";
import { sunAt } from "./sun.js";
import { SIZE, M, N, HALF, generate, hillshade } from "./worldgen.js";
import { makeMicro } from "./materials.js";

const $ = (id) => document.getElementById(id), body = document.body;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v) => Math.round(v).toLocaleString("en-GB");
const LEVELS = ["low", "medium", "high"];
const FIRST = 1, still = matchMedia("(prefers-reduced-motion: reduce)");

// What this visitor prefers, kept in this browser only.
const saved = (() => { try { return JSON.parse(localStorage.getItem("wildland-prefs")) || {}; } catch { return {}; } })();
const prefs = { quality: "auto", volume: 0.8, sense: 1, hud: true, calm: still.matches, pace: 0.2, ...saved };
const keep = () => { try { localStorage.setItem("wildland-prefs", JSON.stringify(prefs)); } catch { /* private browsing */ } };

const S = { eye: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, zoom: 1, time: 100, hour: 10, sun: [0, 1, 0], moon: [0, -1, 0], moonlight: 0.9, cloud: 0.42, mist: 0.06, haze: 1.3, wind: [0.8, 0.6, 0.55], sea: 0.5, water: -999, above: 1.7, fade: 1, rush: 1 };
const sound = new Sound(); sound.level = prefs.volume;
// A handle for the browser's console, and for automated checks.
const wild = (window.wildland = { ready: false, failed: null, hold: false, state: S, sound, level: 0 });
let begun = false; // has the walk started on this island?
let most = 2; // the highest detail this graphics chip has not yet given up on
let world = null, names = null, engine = null, player = null, input = null, last = 0, making = 0, asked = 0, ahead = 0, jump = null, here = "", tipTimer = 0;

const go = (at) => { body.dataset.at = at; };
const tip = (text, ms = 4200) => { $("tip").textContent = text; $("tip").classList.add("on"); clearTimeout(tipTimer); tipTimer = setTimeout(() => $("tip").classList.remove("on"), ms); };
const clock = (h) => { const m = Math.floor(((h % 24) + 24) % 24 * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const progress = (at, text) => { $("bar").firstElementChild.style.transform = `scaleX(${at})`; $("bar").setAttribute("aria-valuenow", Math.round(at * 100)); if (text) $("stage").textContent = text; };

function trouble(title, text, again) { wild.failed = `${title} ${text}`; if (input) { input.on = false; input.free(); } $("troubleTitle").textContent = title; $("troubleText").textContent = text; $("trouble").hidden = false; $("cover").hidden = true; $("again").onclick = () => { $("trouble").hidden = true; $("cover").hidden = false; wild.failed = null; again(); }; $("again").focus(); }

// --- making an island -------------------------------------------------------
function shape(seed) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL("./world.worker.js", import.meta.url), { type: "module" }), pen = $("relief").getContext("2d");
    w.onmessage = ({ data }) => {
      if (data.type === "done") { resolve(data.world); w.terminate(); return; }
      progress(data.at * 0.5, data.stage); if (data.picture) pen.putImageData(new ImageData(data.picture, 384, 384), 0, 0);
    };
    w.onerror = (e) => { w.terminate(); reject(new Error(e.message || "The part of the page that shapes the land did not start.")); };
    w.postMessage({ seed });
  });
}

/** The same work without a worker, for frames that refuse one. The page cannot move while it runs. */
async function shapeHere(seed) {
  progress(0.05, "Shaping the land. The page will pause for a few seconds"); await new Promise((r) => setTimeout(r, 120));
  const w = generate(seed, () => {}); w.micro = makeMicro(seed); w.map = hillshade(w.h, N, 1024, w.water, M);
  $("relief").getContext("2d").putImageData(new ImageData(hillshade(w.h, N, 384, w.water, M), 384, 384), 0, 0); return w;
}

function guessQuality(gl) {
  if (matchMedia("(pointer: coarse)").matches) return "low";
  const x = gl.getExtension("WEBGL_debug_renderer_info"), chip = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  if (/swiftshader|llvmpipe|basic render|software/i.test(chip)) return "low";
  if (/nvidia|geforce|rtx|radeon (rx|pro)|apple m\d|arc\b/i.test(chip)) return "high";
  if (/intel.*(hd|uhd)|mali|adreno|powervr/i.test(chip)) return "low";
  return "medium";
}

/** A fresh picture of the world: also used when the detail is changed. */
async function paint() {
  for (;;) {
    try { return await draw(); } catch (e) {
      if (!e.lost || !lower()) throw e;
      progress(0.5, "The graphics chip gave up. Trying again with less detail"); await new Promise((r) => setTimeout(r, 1200));
    }
  }
}
const lost = () => Object.assign(new Error("The graphics chip was reset or ran out of memory."), { lost: true });
/** Steps down one level of detail. False if there is nothing lower. */
function lower() { const at = LEVELS.indexOf(wild.quality); if (at < 1) return false; most = at - 1; return true; }
async function draw() {
  if (engine) { engine.closing = true; engine.g.gl.getExtension("WEBGL_lose_context")?.loseContext(); engine = null; wild.ready = false; }
  const canvas = document.createElement("canvas"); canvas.tabIndex = 0; canvas.setAttribute("aria-label", "The island"); $("world").replaceChildren(canvas);
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) throw most < 2 ? lost() : Object.assign(new Error("no webgl2"), { plain: true });
  const level = LEVELS[Math.min(most, LEVELS.indexOf(QUALITY[prefs.quality] ? prefs.quality : guessQuality(probe)))]; probe.getExtension("WEBGL_lose_context")?.loseContext();
  wild.quality = level;
  const e = new Engine(canvas, world, QUALITY[level]);
  canvas.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); if (e.closing || engine !== e) return; engine = null; wild.ready = false; openMenu(false); if (lower()) { repaint().then(() => { if (engine) tip("The graphics chip gave up, so the detail has been lowered.", 7000); }); return; } fail(lost(), repaint); });
  e.shadows = e.add(new Shadows(e)); e.flora = e.add(new Flora(e)); e.shadows.casters.push(e.flora); e.add(new Grass(e)); e.add(new Water(e)); e.birds = e.add(new Birds(e));
  adapt.begin(e, level); size(e);
  await e.build((text, at) => progress(0.5 + at * 0.5, text)).catch((x) => { throw e.g.gl.isContextLost() ? lost() : x; });
  if (e.g.gl.isContextLost()) throw lost();
  engine = e; wild.engine = e;
  const old = player; player = new Player(e.ground, e.flora); wild.player = player; player.calm = prefs.calm; player.onStep = footstep;
  player.onSplash = (f, big) => sound.splash(f, big); player.onLand = (f) => { sound.step(surface(), 1); if (f > 0.5) sound.step(surface(), 1); };
  if (old && old.world === world) { player.pos = old.pos; player.yaw = old.yaw; player.pitch = old.pitch; player.flying = old.flying; }
  player.world = world;
  input?.end(); input = new Input(canvas, { stick: $("stick"), knob: $("knob"), jump: $("jump"), sink: $("sink") }, act); input.sense = prefs.sense; wild.input = input;
}

const settle = () => { engine.cut(); engine.flora.fill = true; engine.post.fresh = true; engine.shadows.force = true; };
const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

async function make(seed, state) {
  const turn = ++making; asked = seed; begun = false; go("making"); wild.ready = false; $("ready").hidden = true; $("progress").hidden = false; openMenu(false); sound.pause(true);
  names = nameIsland(seed); $("isle").textContent = names.isle; $("facts").textContent = "An island is being made from scratch."; progress(0, "Starting");
  try {
    const [w] = await Promise.all([shape(seed).catch((e) => { console.warn("Making the island without a worker:", e.message); return shapeHere(seed); }), sound.prepare()]); if (turn !== making) return; world = w; wild.world = w;
    await paint(); if (turn !== making) return;
    const s = world.spawn; S.hour = state?.hour ?? s.hour; player.yaw = state?.yaw ?? s.yaw; player.pitch = state?.pitch ?? 0.02; player.flying = false;
    player.place(state?.x ?? s.x, state?.z ?? s.z); if (state?.fly) { player.flying = true; player.pos[1] = Math.max(player.pos[1], state.y); }
    for (const k of ["cloud", "mist"]) if (state?.[k] !== undefined) S[k] = state[k];
    S.fade = 1; settle(); survey();
    $("facts").textContent = `Highest point ${num(world.peak.h)} m. ${num(world.trees.length / 4)} trees, ${world.rivers.length} rivers and ${world.lakes.length} ${world.lakes.length === 1 ? "lake" : "lakes"}.`;
    last = performance.now(); wild.ready = true;
    // A few unseen frames let the light and shadows settle.
    for (let i = 0; i < 4 && !wild.hold && engine; i++) { tick(1 / 60, true); engine.render(S, 1 / 60); await new Promise((r) => setTimeout(r)); }
    if (!engine) return; // lost just now, and being drawn again
    $("progress").hidden = true; $("ready").hidden = false; go("cover"); $("start").focus({ preventScroll: true });
  } catch (e) { fail(e, () => make(seed, state)); }
}
async function repaint() {
  go("making"); $("ready").hidden = true; $("progress").hidden = false; progress(0.5, "Drawing it again");
  try { await paint(); settle(); last = performance.now(); wild.ready = true; $("progress").hidden = true; $("ready").hidden = false; if (begun) begin(); else { go("cover"); $("start").focus({ preventScroll: true }); } } catch (e) { fail(e, repaint); }
}
function fail(e, again) {
  console.error(e);
  if (e.lost) { trouble("The picture was lost", "The graphics chip was reset or ran out of memory. The island is still here and can be drawn again.", again); return; }
  if (e.plain) trouble("This browser cannot draw the island", "It needs WebGL 2, which is missing or switched off here. A current version of Chrome, Edge, Firefox or Safari with graphics acceleration turned on will show it.", again);
  else trouble("The island could not be made", String(e.message || e).slice(0, 300), again);
}

// --- keeping the picture quick ------------------------------------------------
const PIXELS = { low: 0.9e6, medium: 1.9e6, high: 3.4e6 }, STEPS = [1, 0.86, 0.74, 0.63, 0.54, 0.46];
const adapt = {
  begin(e, level) { this.step = 0; this.times = []; this.good = 0; this.cap = 0; this.capUntil = 0; this.level = level; this.base = e.q.scale; this.told = false; },
  frame(ms) {
    if (ms > 1000) { this.times.length = 0; return; }
    this.times.push(ms); if (this.times.length < 40) return;
    const mid = this.times.sort((a, b) => a - b)[20], now = performance.now(); this.times.length = 0; wild.frameMs = mid;
    if (mid > 23.5 && this.step < STEPS.length - 1) { if (this.rose && now - this.rose < 9000) { this.cap = this.step; this.capUntil = now + 90000; } this.step = Math.min(STEPS.length - 1, this.step + (mid > 42 ? 2 : 1)); this.good = 0; size(engine); }
    else if (mid < 17.6 && this.step > (now < this.capUntil ? this.cap + 1 : 0)) { if (++this.good >= 4) { this.step--; this.good = 0; this.rose = now; size(engine); } }
    else { this.good = 0; if (mid > 45 && this.level !== "low" && !this.told) { this.told = true; tip("This is hard work for the device. Low detail, in the menu, will run more smoothly.", 7000); } }
  },
};
function size(e) {
  if (!e) return; const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, adapt.level === "high" ? 1.5 : 1.25), px = w * h * dpr * dpr;
  e.scale = Math.min(adapt.base, Math.sqrt(PIXELS[adapt.level] / px)) * STEPS[adapt.step]; e.resize(w, h, dpr); wild.level = adapt.step;
}
addEventListener("resize", () => size(engine));

// --- the walk ------------------------------------------------------------------
function surface() {
  const [x, , z] = player.pos, c = engine.ground.cellOf(x, z) * 4, y = player.pos[1], [gx, gz] = engine.ground.grad(x, z), steep = Math.hypot(gx, gz);
  if (y > 560 && steep < 0.9) return "snow"; if (y < 3.6 && steep < 0.5) return "sand"; if (world.aux[c + 3] > 120) return "gravel"; if (steep > 0.8 || player.pos[1] > engine.ground.height(x, z) + 0.2) return "rock";
  return world.veg[c + 1] > 105 ? "litter" : y > 420 ? "gravel" : "grass";
}
const footstep = (strong, wet) => sound.step(wet ? "water" : surface(), strong);

function whereabouts() {
  const [x, , z] = player.pos; let best = names.isle, near = 1;
  const p = world.peak, d = Math.hypot(x - p.x, z - p.z) / 260; if (d < near && player.pos[1] > p.h - 190) { near = d; best = names.peak; }
  world.lakes.forEach((l, i) => { const q = Math.hypot(x - l.wx, z - l.wz) / (l.R * 1.5 + 60); if (q < near) { near = q; best = names.lakes[i]; } });
  return best;
}
const POINTS = ["north", "north-west", "west", "south-west", "south", "south-east", "east", "north-east"];
let wait = 0;
function readings(dt) {
  if ((wait -= dt) > 0) return; wait = 0.2;
  const way = POINTS[((Math.round(player.yaw / (Math.PI / 4)) % 8) + 8) % 8], y = S.eye[1] - 1.7, place = whereabouts(), line = `${y < -0.5 ? `${num(-y)} m below the sea` : `${num(Math.max(0, y))} m`}, facing ${way}, ${clock(S.hour)}`;
  if (place !== here) { here = place; $("place").textContent = place; } if ($("reading").textContent !== line) $("reading").textContent = line;
  const high = player.flying || player.swimming; $("jump").textContent = high ? "Up" : "Jump"; $("sink").hidden = !high;
  if (!$("menu").hidden) { mark(); if (document.activeElement !== $("hour")) $("hour").value = S.hour; $("hourOut").textContent = clock(S.hour); }
}

function tick(dt, quiet) {
  const i = input.sample(dt), playing = body.dataset.at === "playing";
  S.time += dt; const close = i.closer ? 0.3 : 1; S.zoom += (close - S.zoom) * (1 - Math.exp(-dt * 9));
  if (playing) {
    player.yaw += i.yaw * S.zoom; player.pitch = clamp(player.pitch + i.pitch * S.zoom, -1.5, 1.5);
    if (!jump) player.update(dt, i);
    const lean = player.calm || !player.flying ? 0 : clamp(-i.yaw / Math.max(dt, 0.004) * 0.035 - i.x * 0.05, -0.16, 0.16); S.roll += (lean - S.roll) * (1 - Math.exp(-dt * 3));
  } else { player.update(dt, { x: 0, y: 0 }); if (!still.matches && !quiet) player.yaw += Math.sin(S.time * 0.05) * dt * 0.012; }
  // Time of day: its own pace, plus any hours asked for, which pass quickly.
  const extra = ahead * (1 - Math.exp(-dt * 2.2)); ahead -= extra; if (Math.abs(ahead) < 0.002) ahead = 0;
  S.hour = (S.hour + extra + (playing ? dt * prefs.pace / 60 : 0) + 48) % 24; S.rush = 1 + Math.min(40, Math.abs(extra / Math.max(dt, 0.001)) * 30) + prefs.pace;
  S.sun = sunAt(S.hour); S.moon = sunAt(S.hour + 12.7, -6);
  if (jump) {
    jump.t += dt; S.fade = clamp(jump.done ? (jump.t - 0.32) / 0.5 : 1 - jump.t / 0.25, 0, 1);
    if (!jump.done && jump.t > 0.25) { jump.done = true; const fly = player.flying && jump.fly; player.flying = false; player.place(jump.x, jump.z, fly ? 60 : 0); player.flying = fly; if (jump.yaw !== undefined) { player.yaw = jump.yaw; player.pitch = -0.02; } settle(); }
    if (jump.done && jump.t > 0.85) { jump = null; S.fade = 1; }
  }
  const e = player.eye(), G = engine.ground, w = G.waterAt(e[0], e[2]), g = G.height(e[0], e[2]); e[1] = Math.max(e[1], g + 0.25);
  // Keep the eye clearly on one side of the surface, never cut in half by it.
  if (w > g && Math.abs(e[1] - w) < 0.16) e[1] = w + (e[1] >= w || !player.swimming ? 0.16 : -0.16);
  S.eye = e; S.yaw = player.yaw; S.pitch = player.pitch; S.water = w > e[1] ? w : -999; S.above = Math.max(0.3, e[1] - Math.max(g, w));
  S.sea = 0.2 + 0.6 * S.wind[2];
  if (playing) { readings(dt); sound.update(world, e, { dt, above: S.above, altitude: e[1], speed: Math.hypot(...player.vel), night: engine.night || 0, wind: S.wind[2], under: S.water > e[1] }); }
}

function loop(now) {
  requestAnimationFrame(loop); if (!engine || !wild.ready || wild.hold || document.hidden) { last = now; return; }
  const ms = now - last; last = now; if (ms <= 0) return;
  try { const dt = Math.min(ms / 1000, 0.1); tick(dt); engine.render(S, dt); adapt.frame(ms); } catch (e) { wild.ready = false; fail(e, repaint); }
}

function begin() {
  begun = true;
  go("playing"); if (input.touched || matchMedia("(pointer: coarse)").matches) body.classList.add("touch");
  input.on = true; sound.start(); sound.pause(false); engine.canvas.focus({ preventScroll: true }); body.classList.toggle("clear", !prefs.hud);
}
function travel(x, z, yaw, name) { if (jump) return; jump = { t: 0, x: clamp(x, -HALF, HALF), z: clamp(z, -HALF, HALF), yaw, fly: yaw === undefined }; if (name) tip(name, 2600); }

/** Keys and buttons that do one thing. Returns true if it was ours. */
function act(name) {
  if (name === "touch") { body.classList.add("touch"); return true; }
  if (body.dataset.at !== "playing") return false;
  const open = !$("menu").hidden;
  if (name === "menu") openMenu(!open);
  else if (name === "unlocked") { if (!open) openMenu(true); }
  else if (name === "fly" && !open) fly();
  else if (name === "hud") { prefs.hud = !prefs.hud; $("showHud").checked = prefs.hud; body.classList.toggle("clear", !prefs.hud); keep(); }
  else if (name === "later" || name === "earlier") { ahead += name === "later" ? 1 : -1; }
  else if (name === "mute") { prefs.volume = prefs.volume > 0 ? 0 : 0.8; sound.setLevel(prefs.volume); $("volume").value = prefs.volume; outputs(); keep(); tip(prefs.volume ? "Sound on" : "Sound off", 1500); }
  else return false;
  return true;
}
function fly() { player.flying = !player.flying; if (player.flying) { player.vel[1] = 7; tip(body.classList.contains("touch") ? "Flying. Look where you want to go." : "Flying. Look where you want to go, hold Shift to hurry, press F to drop.", 4200); } $("flyBtn").setAttribute("aria-pressed", player.flying); }

// --- the map and menu -----------------------------------------------------------
const pct = (v) => `${(v / SIZE + 0.5) * 100}%`;
/** The nearest dry, fairly level ground outward from a point in the water. */
function shore(x, z, tx, tz) {
  const G = engine.ground; let best = null, cost = 1e9;
  for (let k = 0; k < 32; k++) { const a = k / 32 * 6.2832; for (let r = 20; r < 620; r += 6) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = G.height(px, pz), w = G.waterAt(px, pz); if (h < w + 0.7) continue; const c = Math.hypot(...G.grad(px, pz)) * 500 + world.veg[G.cellOf(px, pz) * 4 + 1] * 0.6 + Math.hypot(px - tx, pz - tz) * 0.05 + r * 0.2; if (c < cost) { cost = c; best = [px, pz]; } break; } }
  return best || [x, z];
}
/** A good spot beside a river: lively water, easy ground, clear of the lakes. */
function bank() {
  const G = engine.ground; let best = null, score = -1e9;
  world.rivers.forEach((r, i) => { for (let k = 3; k < r.length - 3; k += 2) {
    const [x, z] = r[k], w = G.waterAt(x, z), c = G.cellOf(x, z) * 4, f = world.flow, run = Math.hypot(f[c] / 127.5 - 1, f[c + 1] / 127.5 - 1); if (f[c + 3] < 200 || run < 0.35 || w < 4) continue;
    if (world.lakes.some((l) => Math.hypot(x - l.wx, z - l.wz) < l.R * 1.6 + 30)) continue;
    const [ax, az] = r[k - 3], [bx, bz] = r[k + 3], dx = ax - bx, dz = az - bz, l = Math.hypot(dx, dz) || 1;
    for (const s of [-1, 1]) for (let o = 5; o < 22; o += 1.5) { const px = x - dz / l * o * s, pz = z + dx / l * o * s, h = G.height(px, pz); if (h < w + 0.5) continue; const q = -Math.hypot(...G.grad(px, pz)) * 60 - (h - w) * 6 - o + Math.min(k, 40) * 0.3 - Math.abs(f[c + 2] / 255 - 0.35) * 30; if (q > score) { score = q; const up = Math.hypot(ax - px, az - pz) > 4 ? [ax, az] : [x, z]; best = [names.rivers[i % names.rivers.length], px, pz, face(px, pz, ...up)]; } break; }
  } });
  return best;
}
function find(test) { const s = world.spawn; let best = null, bd = 1e9; for (let i = 0; i < M * M; i += 5) { const x = (i % M + 0.5) * SIZE / M - HALF, z = (((i / M) | 0) + 0.5) * SIZE / M - HALF, d = Math.hypot(x - s.x, z - s.z); if (d < bd && test(i, x, z)) { bd = d; best = [x, z]; } } return best; }
function survey() {
  const pen = $("map").getContext("2d"); pen.putImageData(new ImageData(new Uint8ClampedArray(world.map), 1024, 1024), 0, 0);
  $("menuIsle").textContent = names.isle; const s = world.spawn, p = world.peak, G = engine.ground, labels = [[p.x, p.z + 130, `${names.peak} ${num(p.h)} m`], ...world.lakes.map((l, i) => [l.wx, l.wz, names.lakes[i]])];
  const put = []; $("labels").replaceChildren(...labels.filter(([x, z]) => { const ok = put.every(([a, b]) => Math.abs(a - x) > 1100 || Math.abs(b - z) > 260); if (ok) put.push([x, z]); return ok; }).map(([x, z, t]) => { const e = document.createElement("span"); e.textContent = t; e.style.left = `clamp(3.6em, ${pct(x)}, calc(100% - 3.6em))`; e.style.top = pct(z); return e; }));
  // The very top is often a spike, so stand on the best ledge beside it.
  let top = [p.x, p.z], best = -1e9; for (let k = 0; k < 400; k++) { const a = k * 2.4, r = Math.sqrt(k) * 1.8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = G.height(x, z) - Math.hypot(...G.grad(x, z)) * 22; if (q > best) { best = q; top = [x, z]; } }
  const places = [["Where you began", s.x, s.z, s.yaw], [names.peak, ...top, face(...top, 0, 0)]];
  world.lakes.forEach((l, i) => { const [x, z] = shore(l.wx, l.wz, s.x, s.z); places.push([names.lakes[i], x, z, face(x, z, l.wx, l.wz)]); });
  const river = bank(); if (river) places.push(river);
  const wood = find((i) => world.veg[i * 4 + 1] > 245 && world.veg[i * 4 + 5] > 245 && world.veg[i * 4 - 3] > 245); if (wood) places.push(["Deep forest", ...wood, s.yaw]);
  const sand = find((i, x, z) => { const h = G.base(x, z); return h > 1.2 && h < 3.2 && G.waterAt(x, z) < 1 && Math.hypot(...G.grad(x, z)) < 0.14 && Math.hypot(x, z) > 1200; }); if (sand) { const [gx, gz] = G.grad(...sand); places.push(["The shore", ...sand, Math.atan2(gx, gz)]); }
  $("go").replaceChildren(...places.map(([name, x, z, yaw]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.onclick = () => { player.flying = false; $("flyBtn").setAttribute("aria-pressed", false); travel(x, z, yaw, name); openMenu(false); }; return b; }));
  wild.places = places;
}
const mark = () => { $("me").style.left = pct(clamp(player.pos[0], -HALF, HALF)); $("me").style.top = pct(clamp(player.pos[2], -HALF, HALF)); $("me").style.transform = `rotate(${-player.yaw}rad)`; };
$("map").addEventListener("click", (e) => { const r = $("map").getBoundingClientRect(); travel(((e.clientX - r.left) / r.width - 0.5) * SIZE, ((e.clientY - r.top) / r.height - 0.5) * SIZE); openMenu(false); });

function openMenu(open) {
  if (open === !$("menu").hidden) return; $("menu").hidden = !open; $("menuBtn").setAttribute("aria-expanded", open);
  if (!input) return; input.on = !open && body.dataset.at === "playing"; input.release();
  if (open) { input.free(); $("menu").scrollTop = 0; wait = 0; $("seed").value = world.seed; $("close").focus({ preventScroll: true }); } else if (body.dataset.at === "playing") { engine?.canvas.focus({ preventScroll: true }); input.grab(); }
}
const pc = (v) => `${Math.round(v * 100)}%`;
function outputs() { $("hourOut").textContent = clock(S.hour); $("cloudOut").textContent = pc(S.cloud); $("mistOut").textContent = pc(S.mist); $("windOut").textContent = pc(S.wind[2]); $("volumeOut").textContent = pc(prefs.volume); $("senseOut").textContent = pc(prefs.sense); }
const bind = (id, value, set) => { const e = $(id), check = e.type === "checkbox"; if (check) e.checked = value; else e.value = value; e.addEventListener(check || e.tagName === "SELECT" ? "change" : "input", () => { set(check ? e.checked : e.tagName === "SELECT" ? e.value : +e.value); outputs(); keep(); }); };
bind("hour", S.hour, (v) => { S.hour = v; ahead = 0; }); bind("pace", prefs.pace, (v) => { prefs.pace = +v; }); bind("cloud", S.cloud, (v) => { S.cloud = v; }); bind("mist", S.mist, (v) => { S.mist = v; }); bind("wind", S.wind[2], (v) => { S.wind[2] = v; });
bind("volume", prefs.volume, (v) => { prefs.volume = v; sound.setLevel(v); }); bind("sense", prefs.sense, (v) => { prefs.sense = v; input.sense = v; }); bind("calm", prefs.calm, (v) => { prefs.calm = v; player.calm = v; }); bind("showHud", prefs.hud, (v) => { prefs.hud = v; body.classList.toggle("clear", !v); });
bind("quality", prefs.quality, (v) => { prefs.quality = v; most = 2; openMenu(false); repaint(); }); outputs();

const hash = () => { const v = parseInt(location.hash.slice(1), 10); return v > 0 && v < 1e6 ? v : 0; };
const visit = (seed) => { if (hash() === seed) make(seed); else location.hash = seed; }, lucky = () => visit(1 + Math.floor(Math.random() * 99999));
addEventListener("hashchange", () => { const s = hash(); if (s && s !== asked) make(s); });
$("seedForm").addEventListener("submit", (e) => { e.preventDefault(); const v = parseInt($("seed").value, 10); if (v > 0 && v < 1e6) visit(v); else { $("seed").value = ""; $("seed").placeholder = "1 to 999999"; $("seed").focus(); } });
$("random").onclick = lucky; $("other").onclick = lucky; $("close").onclick = () => openMenu(false); $("menuBtn").onclick = () => openMenu($("menu").hidden); $("flyBtn").onclick = () => { fly(); engine.canvas.focus({ preventScroll: true }); };
$("start").onclick = () => { begin(); input.grab(); tip(body.classList.contains("touch") ? "Left thumb walks, right thumb looks." : "Move with W, A, S and D. Look with the mouse. Press F to fly, M for the map.", 7000); };
document.addEventListener("keydown", (e) => { if (e.code === "Escape" && !$("menu").hidden && e.target.closest?.("input, select")) openMenu(false); });
document.addEventListener("visibilitychange", () => { sound.pause(document.hidden || body.dataset.at !== "playing"); input?.release(); });

const touch = matchMedia("(pointer: coarse)").matches;
$("how").textContent = touch ? "Left thumb walks, right thumb looks. Push the stick further to run." : "W, A, S, D to move, mouse to look, Shift to run, Space to jump, F to fly, M for the map.";
$("keys").innerHTML = (touch ? [["Left thumb", "Walk. Push further to run"], ["Right thumb", "Look around"], ["Jump", "Jump, or rise when flying or swimming"], ["Fly", "Take off and drop"]] : [["W A S D", "Move"], ["Mouse", "Look. Click the view to take the pointer"], ["Left and right arrows", "Turn without a mouse"], ["Shift", "Run, or hurry in the air"], ["Space or E", "Jump, rise, swim up"], ["C or Q", "Sink or dive"], ["F", "Fly, and drop again"], ["Z, held", "Look closer"], ["T and G", "An hour later, an hour earlier"], ["H", "Hide or show the readings"], ["N", "Sound off or on"], ["M or Esc", "This menu"], ["Gamepad", "Sticks, A to jump, Y to fly, Start for the menu"]]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");

const state = () => (world && player ? { seed: world.seed, x: player.pos[0], y: player.pos[1], z: player.pos[2], yaw: player.yaw, pitch: player.pitch, fly: player.flying, hour: S.hour, cloud: S.cloud, mist: S.mist } : {});
window.claude?.hot?.snapshot?.(state);
function start(was = {}) { const seed = hash() || was.seed || FIRST; make(seed, was.seed === seed ? was : null); if (!hash()) location.hash = seed; requestAnimationFrame(loop); }
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
