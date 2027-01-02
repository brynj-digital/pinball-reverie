// A thin layer over WebGL2: programs with reflected uniforms, textures,
// framebuffers and one shared uniform block for everything that is the same
// across a frame.
import { COMMON } from "./common.js";

const FRAME = [
  ["viewProj", 16], ["view", 16], ["proj", 16], ["invViewProj", 16], ["prevViewProj", 16], ["viewProjNJ", 16],
  ["shadowMat", 64],
  ["cam", 4], ["light", 4], ["lightCol", 4], ["sun", 4], ["moon", 4], ["wind", 4], ["res", 4],
  ["splits", 4], ["misc", 4], ["misc2", 4], ["jitter", 4], ["camDir", 4],
];

export class Gfx {
  constructor(canvas) {
    const gl = canvas.getContext("webgl2", {
      antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance",
    });
    if (!gl) throw new Error("This world needs WebGL2, which this browser does not offer.");
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("This world needs floating point render targets, which this graphics chip does not offer.");
    gl.getExtension("OES_texture_float_linear");
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.gl = gl;
    this.canvas = canvas;
    this.programs = [];
    this.emptyVao = gl.createVertexArray();
    let n = 0;
    this.off = {};
    for (const [k, s] of FRAME) { this.off[k] = [n, s]; n += s; }
    this.frame = new Float32Array(n);
    this.ubo = gl.createBuffer();
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bufferData(gl.UNIFORM_BUFFER, this.frame.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.bound = [];
    gl.hint(gl.FRAGMENT_SHADER_DERIVATIVE_HINT, gl.NICEST);
  }
  setFrame(name, values, at = 0) { this.frame.set(values, this.off[name][0] + at); }
  upload() {
    const gl = this.gl;
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.frame);
  }

  /** Starts a compile and returns at once; `ready()` waits for them all. */
  program(name, vs, fs, attribs = []) {
    const gl = this.gl;
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, "#version 300 es\n" + COMMON + src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram();
    const v = make(gl.VERTEX_SHADER, vs), f = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    const prog = { name, p, v, f, u: null, texts: [vs, fs] };
    this.programs.push(prog);
    return prog;
  }
  quad(name, fs) { return this.program(name, QUAD_VS, fs); }
  finish(prog) {
    const gl = this.gl;
    if (!gl.getProgramParameter(prog.p, gl.LINK_STATUS)) {
      const log = [gl.getShaderInfoLog(prog.v), gl.getShaderInfoLog(prog.f), gl.getProgramInfoLog(prog.p)].filter(Boolean).join("\n");
      throw new Error(`Shader "${prog.name}" did not build: ${log}`);
    }
    gl.deleteShader(prog.v);
    gl.deleteShader(prog.f);
    const u = {}, reads = [0, 0];
    let unit = 0;
    const samplers = new Map([
      [gl.SAMPLER_2D, 1], [gl.SAMPLER_3D, 1], [gl.SAMPLER_2D_ARRAY, 1], [gl.SAMPLER_2D_ARRAY_SHADOW, 1], [gl.SAMPLER_2D_SHADOW, 1], [gl.UNSIGNED_INT_SAMPLER_2D, 1],
    ]);
    gl.useProgram(prog.p);
    const count = gl.getProgramParameter(prog.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const a = gl.getActiveUniform(prog.p, i);
      const loc = gl.getUniformLocation(prog.p, a.name);
      if (!loc) continue;
      const key = a.name.replace("[0]", "");
      if (samplers.has(a.type)) { gl.uniform1i(loc, unit); u[key] = { loc, unit: unit++ }; prog.texts.forEach((t, k) => { if (new RegExp(`\\b${key}\\b`).test(t)) reads[k]++; }); }
      else u[key] = { loc, type: a.type };
    }
    // The usual limit. Some drivers allow more, and would hide the fault from whoever made it.
    if (Math.max(...reads) > 16) throw new Error(`Shader "${prog.name}" reads ${Math.max(...reads)} textures, and most graphics chips allow 16.`);
    const b = gl.getUniformBlockIndex(prog.p, "Frame");
    if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(prog.p, b, 0);
    prog.u = u;
  }
  async ready(onProgress = () => {}) {
    const gl = this.gl;
    const todo = this.programs.filter((p) => !p.u);
    let done = 0;
    for (const p of todo) {
      if (this.parallel) while (!gl.getProgramParameter(p.p, this.parallel.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 8));
      this.finish(p);
      onProgress(++done / todo.length);
      if (!this.parallel) await new Promise((r) => setTimeout(r));
    }
  }
  /** Waits for the graphics chip to catch up. Handed seconds of work at once,
   * a slow one is taken for a hung one and reset. */
  async settled() {
    const gl = this.gl, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    while (s && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 2));
    gl.deleteSync(s);
  }
  use(prog, uniforms) {
    if (!prog.u) this.finish(prog);
    this.gl.useProgram(prog.p);
    this.cur = prog;
    if (uniforms) this.set(uniforms);
  }
  set(values) {
    const gl = this.gl, u = this.cur.u;
    for (const k in values) {
      const s = u[k];
      if (!s) continue;
      const v = values[k];
      if (s.unit !== undefined) { this.bind(s.unit, v); continue; }
      switch (s.type) {
        case gl.FLOAT: typeof v === "number" ? gl.uniform1f(s.loc, v) : gl.uniform1fv(s.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(s.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(s.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(s.loc, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(s.loc, false, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(s.loc, v); break;
      }
    }
  }
  bind(unit, tex) {
    const gl = this.gl;
    if (this.bound[unit] === tex) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(tex.target, tex.t);
    this.bound[unit] = tex;
  }

  /** opts: w h d, fmt, target, linear, mips, wrap, data, maxLevel, aniso */
  texture(o) {
    const gl = this.gl;
    const target = o.target === "3d" ? gl.TEXTURE_3D : o.target === "array" ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    const F = {
      rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE],
      rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT],
      r32f: [gl.R32F, gl.RED, gl.FLOAT], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT], r11: [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV],
      depth: [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT], depth24: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT],
    }[o.fmt];
    const t = gl.createTexture();
    const tex = { t, target, w: o.w, h: o.h, d: o.d || 1, fmt: o.fmt };
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(target, t);
    this.bound[15] = null;
    const levels = o.mips ? Math.min(o.maxLevel ?? 99, Math.floor(Math.log2(Math.max(o.w, o.h, target === gl.TEXTURE_3D ? o.d : 1)))) + 1 : 1;
    if (target === gl.TEXTURE_2D) gl.texStorage2D(target, levels, F[0], o.w, o.h);
    else gl.texStorage3D(target, levels, F[0], o.w, o.h, o.d);
    if (o.data) {
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const type = o.data instanceof Float32Array ? gl.FLOAT : F[2];
      if (target === gl.TEXTURE_2D) gl.texSubImage2D(target, 0, 0, 0, o.w, o.h, F[1], type, o.data);
      else gl.texSubImage3D(target, 0, 0, 0, 0, o.w, o.h, o.d, F[1], type, o.data);
    }
    const lin = o.linear !== false && !o.fmt.startsWith("depth") ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, o.compare ? gl.LINEAR : lin);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, o.compare ? gl.LINEAR : o.mips ? (lin === gl.LINEAR ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_NEAREST) : lin);
    const wrap = o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, o.wrapS ? gl.REPEAT : wrap);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
    if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, wrap);
    if (o.compare) { gl.texParameteri(target, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(target, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    if (o.aniso && this.aniso) gl.texParameterf(target, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    if (o.mips && o.data) gl.generateMipmap(target);
    return tex;
  }
  mipmap(tex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(tex.target, tex.t);
    gl.generateMipmap(tex.target);
    this.bound[15] = null;
  }
  free(...list) { for (const t of list) if (t) { if (t.f) this.gl.deleteFramebuffer(t.f); else this.gl.deleteTexture(t.t); this.bound = []; } }

  /** colours: textures or [texture, layer] pairs. */
  target(colours, depth) {
    const gl = this.gl;
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    const att = (point, c) => {
      const [t, layer] = Array.isArray(c) ? c : [c];
      if (layer === undefined) gl.framebufferTexture2D(gl.FRAMEBUFFER, point, gl.TEXTURE_2D, t.t, 0);
      else gl.framebufferTextureLayer(gl.FRAMEBUFFER, point, t.t, 0, layer);
      return t;
    };
    const first = colours.map((c, i) => att(gl.COLOR_ATTACHMENT0 + i, c));
    gl.drawBuffers(colours.length ? colours.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]);
    let d;
    if (depth) d = att(gl.DEPTH_ATTACHMENT, depth);
    const size = first[0] || d;
    return { f, w: size.w, h: size.h };
  }
  begin(target, w, h) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
    gl.viewport(0, 0, w ?? target.w, h ?? target.h);
  }
  blit(prog, target, uniforms, w, h) {
    const gl = this.gl;
    this.begin(target, w, h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    this.use(prog, uniforms);
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** layout: [[size, type?, divisor?], ...] in attribute order, interleaved. */
  mesh(data, layout, index) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = layout.reduce((a, s) => a + s, 0) * 4;
    let o = 0;
    layout.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, stride, o); o += s * 4; });
    let count = (data.length * 4) / stride, type = 0;
    if (index) {
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      count = index.length;
      type = index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    }
    gl.bindVertexArray(null);
    return { vao, vb, count, type, next: layout.length };
  }
  /** Adds a per instance stream to a mesh. */
  instances(mesh, buffer, layout) {
    const gl = this.gl;
    gl.bindVertexArray(mesh.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = layout.reduce((a, s) => a + s, 0) * 4;
    let o = 0;
    layout.forEach((s, i) => {
      const a = mesh.next + i;
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, s, gl.FLOAT, false, stride, o);
      gl.vertexAttribDivisor(a, 1);
      o += s * 4;
    });
    gl.bindVertexArray(null);
  }
  dynamicBuffer(floats) {
    const gl = this.gl;
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, floats * 4, gl.DYNAMIC_DRAW);
    return b;
  }
  stream(buffer, data, count) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count);
  }
  draw(mesh, instances = 1, from = 0, count = mesh.count) {
    const gl = this.gl;
    gl.bindVertexArray(mesh.vao);
    if (mesh.type) gl.drawElementsInstanced(gl.TRIANGLES, count, mesh.type, from * (mesh.type === gl.UNSIGNED_INT ? 4 : 2), instances);
    else gl.drawArraysInstanced(gl.TRIANGLES, from, count, instances);
  }
}

export const QUAD_VS = `
out vec2 vUv;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
