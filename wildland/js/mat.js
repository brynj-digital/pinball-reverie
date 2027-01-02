// The little matrix and vector arithmetic the renderer needs (column major).
export const mat4 = () => new Float32Array(16);

export function perspective(o, fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  o.fill(0);
  o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = (2 * far * near) / (near - far);
  return o;
}
export function ortho(o, l, r, b, t, n, f) {
  o.fill(0);
  o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
  o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
  return o;
}
export function lookDir(o, eye, d, up = [0, 1, 0]) {
  const z = norm([-d[0], -d[1], -d[2]]);
  const x = norm(cross(up, z));
  const y = cross(z, x);
  o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[3] = 0;
  o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[7] = 0;
  o[8] = x[2]; o[9] = y[2]; o[10] = z[2]; o[11] = 0;
  o[12] = -dot(x, eye); o[13] = -dot(y, eye); o[14] = -dot(z, eye); o[15] = 1;
  return o;
}
export function mul(o, a, b) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) TMP[c * 4 + r] = a[r] * b0 + a[r + 4] * b1 + a[r + 8] * b2 + a[r + 12] * b3;
  }
  o.set(TMP);
  return o;
}
const TMP = new Float64Array(16);
export function invert(o, m) {
  const a = m, b = new Float64Array(12);
  b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4];
  b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6];
  b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12];
  b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14];
  const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
  const t = [
    a[5] * b[11] - a[6] * b[10] + a[7] * b[9], a[2] * b[10] - a[1] * b[11] - a[3] * b[9], a[13] * b[5] - a[14] * b[4] + a[15] * b[3], a[10] * b[4] - a[9] * b[5] - a[11] * b[3],
    a[6] * b[8] - a[4] * b[11] - a[7] * b[7], a[0] * b[11] - a[2] * b[8] + a[3] * b[7], a[14] * b[2] - a[12] * b[5] - a[15] * b[1], a[8] * b[5] - a[10] * b[2] + a[11] * b[1],
    a[4] * b[10] - a[5] * b[8] + a[7] * b[6], a[1] * b[8] - a[0] * b[10] - a[3] * b[6], a[12] * b[4] - a[13] * b[2] + a[15] * b[0], a[9] * b[2] - a[8] * b[4] - a[11] * b[0],
    a[5] * b[7] - a[4] * b[9] - a[6] * b[6], a[0] * b[9] - a[1] * b[7] + a[2] * b[6], a[13] * b[1] - a[12] * b[3] - a[14] * b[0], a[8] * b[3] - a[9] * b[1] + a[10] * b[0],
  ];
  for (let i = 0; i < 16; i++) o[i] = t[i] * d;
  return o;
}
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Six planes from a view projection matrix, as [x, y, z, w] facing in. */
export function frustum(m) {
  const p = [];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const v = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]];
    const l = Math.hypot(v[0], v[1], v[2]);
    p.push(v.map((k) => k / l));
  }
  return p;
}
export function boxVisible(planes, x0, y0, z0, x1, y1, z1) {
  for (const p of planes) {
    if (p[0] * (p[0] > 0 ? x1 : x0) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z1 : z0) + p[3] < 0) return false;
  }
  return true;
}
export function sphereVisible(planes, x, y, z, r) {
  for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false;
  return true;
}
