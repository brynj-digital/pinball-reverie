// Everything heard is worked out here: wind, leaves, running water, surf,
// birdsong, crickets, owls and footsteps. No recordings are used.
import { M, SIZE } from "./worldgen.js";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const R = Math.random, RATE = 44100;

export class Sound {
  constructor() { this.ctx = null; this.level = 0.8; this.t = 0; this.env = { forest: 0, wild: 0, stream: 0, roar: 0, lake: 0, sea: 0, open: 1 }; this.nextBird = 2; this.nextOwl = 20; }

  /** Works out the loops ahead of time, pausing between them. */
  async prepare() {
    if (this.raw) return; const sr = RATE, rest = () => new Promise((r) => setTimeout(r));
    const loop = (seconds, make) => {
      // Two channels of noise whose end is faded into its beginning.
      const n = Math.floor(sr * seconds), x = Math.floor(sr * 0.5);
      return [0, 1].map(() => { const f = make(sr), a = new Float32Array(n + x), d = new Float32Array(n); for (let i = 0; i < n + x; i++) a[i] = f(i / sr); for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; d[i] = a[i] * Math.sqrt(k) + (i < x ? a[n + i] * Math.sqrt(1 - k) : 0); } return d; });
    };
    const white = () => R() * 2 - 1;
    const pink = () => { let a = 0, b = 0, d = 0; return () => { const w = white(); a = 0.997 * a + w * 0.029591; b = 0.985 * b + w * 0.032534; d = 0.95 * d + w * 0.048056; return (a + b + d + w * 0.01) * 0.8; }; };
    // Running water is thousands of small bubbles, each a falling or rising ring.
    const brook = (rate, lo, hi) => (sr) => {
      const p = pink(), ring = []; let wait = 0, l = 0;
      return () => {
        if (--wait <= 0) { wait = -Math.log(R() + 1e-9) * sr / rate; const f = lo * Math.pow(hi / lo, R()); ring.push({ p: 0, f, up: 1 + R() * 0.00006, a: 0.05 + 0.13 * R() * R(), k: Math.exp(-(f * 0.045 + 12) / sr) }); }
        let s = 0; for (let i = ring.length - 1; i >= 0; i--) { const b = ring[i]; b.p += b.f / sr * 6.2832; b.f *= b.up; b.a *= b.k; s += Math.sin(b.p) * b.a; if (b.a < 0.001) ring.splice(i, 1); }
        l += (p() - l) * 0.25; return s * 0.6 + l * 0.44;
      };
    };
    const cricket = (sr) => { const voices = Array.from({ length: 7 }, () => ({ f: 3900 + R() * 1100, rate: 2.1 + R() * 0.9, ph: R(), a: 0.03 + 0.07 * R(), p: 0 })); return (t) => { let s = 0; for (const v of voices) { const u = (t * v.rate + v.ph) % 1; v.p += v.f / sr * 6.2832; if (u < 0.34) { const q = (u / 0.34 * 4) % 1; s += Math.sin(v.p) * v.a * Math.sin(Math.PI * q) ** 2; } } return s; }; };
    const raw = {};
    for (const [k, len, make] of [["air", 7, pink], ["hiss", 5, () => white], ["brook", 6, brook(90, 420, 2600)], ["lap", 8, brook(9, 240, 900)], ["cricket", 6, cricket]]) { raw[k] = loop(len, make); await rest(); }
    this.raw = raw;
  }

  /** Call from a click, as browsers require. */
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !this.raw) return;
    const c = (this.ctx = new AC()), sr = c.sampleRate;
    this.out = c.createGain(); this.out.gain.value = 0;
    this.muffle = c.createBiquadFilter(); this.muffle.type = "lowpass"; this.muffle.frequency.value = 18000;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    this.muffle.connect(this.out).connect(comp).connect(c.destination);
    // The echo of open country: a soft tail that darkens as it fades.
    const len = Math.floor(sr * 2.4), ir = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < len; i++) { const t = i / len; l += ((R() * 2 - 1) - l) * (0.6 - 0.5 * t); d[i] = l * Math.pow(1 - t, 3.2) * (i < 700 ? i / 700 : 1); } }
    this.echo = c.createConvolver(); this.echo.buffer = ir; const eg = c.createGain(); eg.gain.value = 0.5; this.echo.connect(eg).connect(this.muffle);

    const bed = (buffer, type, freq, q) => {
      const s = c.createBufferSource(); s.buffer = buffer; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = 0;
      s.connect(f).connect(g).connect(this.muffle); s.start(0, R() * buffer.duration); return { f, g };
    };
    const buf = (k) => { const d = this.raw[k], b = c.createBuffer(2, d[0].length, RATE); b.copyToChannel(d[0], 0); b.copyToChannel(d[1], 1); return b; }, air = buf("air"), hiss = buf("hiss");
    this.beds = {
      wind: bed(air, "bandpass", 320, 0.5), howl: bed(air, "bandpass", 640, 3.5), leaves: bed(hiss, "bandpass", 4200, 0.45), surf: bed(air, "lowpass", 900, 0.3), rush: bed(hiss, "bandpass", 900, 0.35),
      brook: bed(buf("brook"), "lowpass", 5200, 0.3), lap: bed(buf("lap"), "lowpass", 1400, 0.4), cricket: bed(buf("cricket"), "highpass", 2500, 0.3), deep: bed(air, "lowpass", 180, 0.8),
    };
    this.grit = hiss;
    this.setLevel(this.level);
  }
  setLevel(v) { this.level = v; if (this.ctx) this.out.gain.setTargetAtTime(v * v * 1.7, this.ctx.currentTime, 0.1); }
  pause(on) { if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : this.level * this.level * 1.7, this.ctx.currentTime, 0.25); }

  /** Look around for water and trees: cheap enough to do a few times a second. */
  listen(world, x, z) {
    const e = this.env, cell = SIZE / M, ix = Math.floor((x / SIZE + 0.5) * M), iz = Math.floor((z / SIZE + 0.5) * M);
    const inside = ix >= 0 && iz >= 0 && ix < M && iz < M, o = inside ? (iz * M + ix) * 4 : 0;
    e.forest = inside ? world.veg[o + 1] / 255 : 0; let stream = 0, roar = 0, lake = 0, sea = 0, pan = 0, sum = 1e-4;
    for (let r = 0; r <= 26; r += r < 6 ? 1 : 3) for (let k = 0, n = r ? Math.min(24, r * 6) : 1; k < n; k++) {
      const a = k / n * 6.2832, qx = ix + Math.round(Math.cos(a) * r), qz = iz + Math.round(Math.sin(a) * r), d = r * cell;
      if (qx < 0 || qz < 0 || qx >= M || qz >= M) { sea = Math.max(sea, 1 - d / 160); continue; }
      const i = qz * M + qx; if (world.flow[i * 4 + 3] < 200) continue;
      const fx = world.flow[i * 4] / 127.5 - 1, fz = world.flow[i * 4 + 1] / 127.5 - 1, run = Math.hypot(fx, fz), fast = world.flow[i * 4 + 2] / 255;
      if (world.water[i] < 0.6) sea = Math.max(sea, 1 - d / 160);
      else if (run > 0.15) { const g = Math.exp(-d / 24); stream = Math.max(stream, g); const f = fast * Math.exp(-d / 60); roar = Math.max(roar, f); pan += Math.cos(a) * g; sum += g; }
      else lake = Math.max(lake, 1 - d / 26);
    }
    Object.assign(e, { stream, roar, lake, sea });
  }

  /** s: { dt, height above ground, altitude, speed, night 0 to 1, wind 0 to 1, under, time } */
  update(world, p, s) {
    if (!this.ctx || this.ctx.state !== "running") return;
    this.t += s.dt; if (!this.last || this.t - this.last > 0.3) { this.last = this.t; this.listen(world, p[0], p[2]); this.mix(s); }
    if ((this.nextBird -= s.dt) < 0) { const near = this.env.forest, go = (1 - s.night) * (s.above < 80 ? 1 : 0) * (s.altitude < 620 ? 1 : 0); this.nextBird = 0.5 + R() * R() * (near > 0.25 ? 5 : 13); if (go > 0.3 && !s.under) this.bird(near, s.altitude); }
    if ((this.nextOwl -= s.dt) < 0) { this.nextOwl = 14 + R() * 30; if (s.night > 0.6 && this.env.forest > 0.05 && s.above < 60 && !s.under) this.owl(); }
  }
  mix(s) {
    const e = this.env, b = this.beds, now = this.ctx.currentTime, set = (k, v, f) => { b[k].g.gain.setTargetAtTime(v, now, 0.5); if (f) b[k].f.frequency.setTargetAtTime(f, now, 0.6); };
    const gust = 0.55 + 0.45 * Math.sin(this.t * 0.37 + 2 * Math.sin(this.t * 0.13)) * Math.sin(this.t * 0.21 + 1), high = smooth(120, 700, s.altitude), open = 1 - e.forest * 0.6, fast = clamp(s.speed / 150), up = clamp(s.above / 120);
    const near = s.under ? 0 : 1 - smooth(20, 260, s.above), w = s.wind * (0.35 + 0.65 * gust);
    set("wind", s.under ? 0 : clamp(0.10 + w * open * (0.34 + 0.5 * high) + 0.28 * up + fast * 1.1, 0, 1.3), 230 + 330 * w + 240 * high + 800 * fast);
    set("howl", s.under ? 0 : (high * 0.10 + fast * 0.10) * w, 420 + 420 * gust);
    set("leaves", near * w * (0.02 + 0.13 * e.forest), 3200 + 1500 * gust);
    set("brook", near * e.stream * 0.85); set("rush", near * e.roar * 0.34, 700 + 500 * e.roar); set("lap", near * e.lake * 0.7);
    const wave = 0.5 + 0.5 * Math.sin(this.t * 0.78) * Math.sin(this.t * 0.31 + 0.7); set("surf", near * Math.pow(Math.max(0, e.sea), 1.5) * (0.28 + 0.75 * wave), 480 + 1100 * wave);
    set("cricket", near * s.night * (1 - e.forest * 0.6) * (s.altitude < 320 ? 0.34 : 0)); set("deep", s.under ? 0.9 : 0);
    this.muffle.frequency.setTargetAtTime(s.under ? 480 : 18000, now, 0.08);
  }
  voice(pan, gain, wet) {
    const c = this.ctx, g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; g.gain.value = gain; g.connect(p); p.connect(this.muffle); const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(this.echo);
    return g;
  }
  note(dest, at, len, f0, f1, amp, wob = 0, rate = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(amp, at + Math.min(0.018, len * 0.3)); g.gain.setTargetAtTime(0.0001, at + len * 0.6, len * 0.16); o.connect(g).connect(dest); o.start(at); o.stop(at + len + 0.12);
    if (wob) { const m = c.createOscillator(), k = c.createGain(); m.frequency.value = rate; k.gain.value = wob; m.connect(k).connect(o.frequency); m.start(at); m.stop(at + len + 0.12); }
  }
  bird(forest, altitude) {
    const dist = 0.15 + 0.85 * R(), v = this.voice(R() * 1.8 - 0.9, 0.13 * (1 - dist * 0.8) * (0.5 + 0.5 * forest + 0.2), 0.3 + dist * 0.9), now = this.ctx.currentTime + 0.05, k = altitude > 420 ? 4 : this.env.sea > 0.35 && R() < 0.6 ? 5 : Math.floor(R() * 4), tune = 0.9 + R() * 0.2; let t = now;
    if (k === 0) { const n = 3 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { this.note(v, t, 0.11, 4700 * tune, 4500 * tune, 0.5); t += 0.15; this.note(v, t, 0.15, 3500 * tune, 3400 * tune, 0.55); t += 0.23; } } // two notes, over and over, like a great tit
    else if (k === 1) { const n = 12 + Math.floor(R() * 7); for (let i = 0; i < n; i++) { const u = i / n, f = (5600 - 2300 * u) * tune; this.note(v, t, 0.06, f * 1.15, f * 0.82, 0.25 + 0.35 * u); t += 0.095 - 0.03 * u; } this.note(v, t, 0.3, 2700 * tune, 4300 * tune, 0.55, 260, 24); } // a tumbling finch
    else if (k === 2) { const n = 4 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const l = 0.14 + R() * 0.24, f = (1700 + R() * 1300) * tune; this.note(v, t, l, f, f * (0.75 + R() * 0.55), 0.55, 40 + R() * 90, 6 + R() * 22); t += l + 0.03 + R() * 0.12; } this.note(v, t, 0.2, 5200, 6800, 0.14, 700, 31); } // a slow, fluting thrush
    else if (k === 3) { const n = 2 + Math.floor(R() * 5); for (let i = 0; i < n; i++) { this.note(v, t, 0.05, 6900 * tune, 5400 * tune, 0.35); t += 0.1 + R() * 0.16; } } // small contact calls
    else if (k === 4) { for (let i = 0; i < 2; i++) { this.note(v, t, 0.42, 1500 * tune, 760 * tune, 0.3, 60, 38); t += 0.55; } } // a raven or buzzard over the tops
    else { const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { this.note(v, t, 0.3, 1250 * tune, 1900 * tune, 0.3, 45, 27); this.note(v, t, 0.3, 2500 * tune, 3750 * tune, 0.12, 80, 27); t += 0.38 + R() * 0.1; } } // gulls
    setTimeout(() => v.disconnect(), (t - now + 3.5) * 1000);
  }
  owl() {
    const v = this.voice(R() * 1.6 - 0.8, 0.12 + 0.1 * R(), 1.1); let t = this.ctx.currentTime + 0.05; this.note(v, t, 0.7, 420, 395, 0.6); t += 2.1; for (const l of [0.14, 0.14, 1.3]) { this.note(v, t, l, 400, 385, 0.55, l > 1 ? 9 : 0, 13); t += l + 0.13; } setTimeout(() => v.disconnect(), 9000);
  }
  puff(at, len, type, freq, q, amp, pan = 0) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), v = this.voice(pan, 1, 0.05); s.buffer = this.grit; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(amp, at + len * 0.14); g.gain.exponentialRampToValueAtTime(0.0002, at + len); s.connect(f).connect(g).connect(v); s.start(at, R() * 4, len + 0.02); s.onended = () => v.disconnect();
  }
  step(kind, strong) {
    if (!this.ctx || this.ctx.state !== "running") return; this.foot = -(this.foot || 1); const t = this.ctx.currentTime, a = (0.5 + 0.5 * strong) * (0.85 + 0.3 * R()), p = this.foot * 0.14;
    this.puff(t, 0.09, "lowpass", 150 + 60 * R(), 0.8, 0.34 * a, p); // the weight of the foot
    if (kind === "grass") { this.puff(t + 0.01, 0.17, "bandpass", 2500 + 900 * R(), 0.7, 0.07 * a, p); this.puff(t + 0.06, 0.13, "bandpass", 4200, 0.8, 0.035 * a, p); }
    else if (kind === "litter") for (let i = 0; i < 5; i++) this.puff(t + 0.015 + i * 0.022 * (0.6 + R()), 0.05, "bandpass", 2200 + 3200 * R(), 1.4, 0.11 * a * (0.4 + R()), p);
    else if (kind === "rock") { this.puff(t, 0.045, "bandpass", 1500 + 500 * R(), 1.6, 0.22 * a, p); this.puff(t + 0.035, 0.05, "highpass", 3800, 0.6, 0.035 * a, p); }
    else if (kind === "gravel") for (let i = 0; i < 7; i++) this.puff(t + i * 0.016 * (0.6 + R()), 0.035, "bandpass", 1500 + 2600 * R(), 2.2, 0.19 * a * (0.4 + R()), p);
    else if (kind === "sand") this.puff(t + 0.01, 0.2, "bandpass", 1500, 0.5, 0.085 * a, p);
    else if (kind === "snow") { this.puff(t, 0.2, "bandpass", 1100 + 200 * R(), 1.1, 0.19 * a, p); this.puff(t + 0.05, 0.12, "bandpass", 2400, 1.6, 0.07 * a, p); }
    else this.splash(0.2 * a, false);
  }
  splash(force, big) {
    if (!this.ctx || this.ctx.state !== "running") return; const t = this.ctx.currentTime, n = big ? 14 : 5; this.puff(t, big ? 0.9 : 0.22, "bandpass", big ? 900 : 1500, 0.5, 0.5 * force + 0.05);
    for (let i = 0; i < n; i++) { const v = this.voice(R() - 0.5, 0.25 * force + 0.05, 0.1), f = 400 + R() * 1400, at = t + 0.02 + R() * (big ? 0.7 : 0.2); this.note(v, at, 0.07, f, f * 1.5, 0.3); setTimeout(() => v.disconnect(), 1800); }
  }
}
