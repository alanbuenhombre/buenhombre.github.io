// Circuito: posiciones por distancia, alturas de la rampa y obstáculos fijos.
export let L = 0, N = 0, PTS, TAN, CUR, HALF, RUG, W;
export function cargar(m) {
  W = m; PTS = m.pista.pts; N = PTS.length; L = N; HALF = m.pista.half; RUG = m.pista.rug;
  TAN = PTS.map((_, i) => { const a = PTS[(i + N - 2) % N], b = PTS[(i + 2) % N], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return [x / l, z / l]; });
  CUR = PTS.map((_, i) => { const a = TAN[(i + N - 3) % N], b = TAN[(i + 3) % N]; return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / 6; });
}
export function en(s, lat = 0) {
  s = ((s % N) + N) % N; const i = Math.floor(s), f = s - i, a = PTS[i], b = PTS[(i + 1) % N], t = TAN[i];
  return { x: a[0] + (b[0] - a[0]) * f - t[1] * lat, z: a[1] + (b[1] - a[1]) * f + t[0] * lat, tx: t[0], tz: t[1], yaw: Math.atan2(t[0], t[1]) };
}
export function cerca(x, z, i0, w = 14) {
  let best = 1e9, bi = i0; for (let k = -w; k <= w; k++) { const i = (i0 + k + N) % N, d = (PTS[i][0] - x) ** 2 + (PTS[i][1] - z) ** 2; if (d < best) { best = d; bi = i; } }
  return [bi, Math.sqrt(best)];
}
export function indice(x, z) { return cerca(x, z, 0, N >> 1)[0]; }
const RZ = -36;
export const rampa = (x) => { const [a, b, h, p] = W.ramp; return x < b || x > a + 6.5 ? -1 : .12 + h * Math.max(0, Math.min(1, (a - x) / (a - b))) ** p; };
export const enRampa = (x, z) => Math.abs(z - RZ) < 2.62 && x >= W.ramp[1] && x <= W.ramp[0] + 6;
export function suelo(x, z, y) {
  let g = x > RUG[0] && x < RUG[2] && z > RUG[1] && z < RUG[3] ? .22 : 0;
  if (enRampa(x, z)) { const r = rampa(x); if (y > r - 1.1) g = Math.max(g, r); }
  return g;
}
// [x, z, medio x, medio z, giro, alto]
export const CAJAS = [
  [61.4, 21.5, 3.6, 24, 0, 60], [-5.5, -22, 6.6, 4.9, 0, 6.5], [-29.5, -49, 5.6, 5.2, 0, 17], [24, -50, 8.2, 3.6, 0, 11], [-3, -47, 9.4, 3.3, -.15, 6.5],
  [-37.5, -3.5, 1.6, 1.6, 0, 13], [-62.5, -3.5, 1.6, 1.6, 0, 13], [-37.5, -46.5, 1.6, 1.6, 0, 18], [-62.5, -46.5, 1.6, 1.6, 0, 18],
  [44, 46, 5, 1.7, 0, 15], [52, 42, 5, 1.7, 0, 9], [-16, 50, 5, 1.7, 0, 12], [-62, 46, 5, 1.7, 0, 9],
  [-12, 9.5, 1.3, 2.4, 0, 3.4], [-12, 3.9, 1.3, 2.4, .05, 3.4], [-12, -1.7, 1.3, 2.4, .1, 3.4],
  [-8, 35.1, 1.55, .8, 0, 9.5], [-8, 44.9, 1.55, .8, 0, 9.5], [57, 48.6, 6, 1.6, 0, 3.2],
];
export const CIRC = [[38.8, 22.5, 3.9, 8], [2, -36, 5.7, 9], [-22, -49, 5.2, 10], [-8, -50, 3.2, 6], [56, -46, 8.2, 23], [-38, 11, 4.3, 14], [40.5, -48.6, 6.6, 16]];
export function preparar() { // lápiz, vitral y edificios, tomados de la misma escena
  const lap = (x, z, a, l) => CAJAS.push([x + Math.sin(a) * l / 2, z + Math.cos(a) * l / 2, .6, l / 2, a, 1.3]);
  lap(-52, 6, .3, 13);
  for (const c of W.torres) CAJAS.push(c); for (const c of W.circ || []) CIRC.push(c);
  const { p, yaw } = W.arch, c = Math.cos(yaw), s = Math.sin(yaw);
  for (const k of [-1, 1]) CAJAS.push([p[0] + c * 4.15 * k, p[1] - s * 4.15 * k, .22, 6.2, yaw, 8.5]);
}
export function chocar(o, r) { // empuja un círculo fuera de lo fijo; devuelve fuerza del golpe
  let hit = 0; const push = (nx, nz, d) => { o.x += nx * d; o.z += nz * d; const v = o.vx * nx + o.vz * nz; if (v < 0) { o.vx -= nx * v * 1.35; o.vz -= nz * v * 1.35; hit = Math.max(hit, -v); } };
  if (o.x < -64 + r) push(1, 0, -64 + r - o.x); if (o.x > 64 - r) push(-1, 0, o.x - 64 + r); if (o.z < -54 + r) push(0, 1, -54 + r - o.z); if (o.z > 53 - r) push(0, -1, o.z - 53 + r);
  for (const [x, z, R, h] of CIRC) { if (o.y > h) continue; const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > .001) push(dx / d, dz / d, m - d); }
  for (const [x, z, hx, hz, a, h] of CAJAS) {
    if (!hx || o.y > h) continue; const dx = o.x - x, dz = o.z - z, c = Math.cos(a), s = Math.sin(a), lx = dx * c - dz * s, lz = dx * s + dz * c;
    const ex = hx + r - Math.abs(lx), ez = hz + r - Math.abs(lz); if (ex <= 0 || ez <= 0) continue;
    let nx = 0, nz = 0, d; if (ex < ez) { nx = Math.sign(lx) || 1; d = ex; } else { nz = Math.sign(lz) || 1; d = ez; }
    push(nx * c + nz * s, -nx * s + nz * c, d);
  }
  const rx = W.ramp; // costados de la rampa
  if (o.x > rx[1] - r && o.x < rx[0] - 3 && Math.abs(o.z - RZ) < 2.7 + r) {
    const h = rampa(Math.max(o.x, rx[1] + .01));
    if (o.y < h - 1.1) { if (o.x < rx[1] + .4) push(-1, 0, .3); else { const n = Math.sign(o.z - RZ) || 1; push(0, n, 2.7 + r - Math.abs(o.z - RZ)); } }
    else if (o.y < h + .7 && Math.abs(o.z - RZ) > 2.4 - r) { const n = Math.sign(o.z - RZ); push(0, -n, Math.abs(o.z - RZ) - 2.4 + r); }
  }
  return hit;
}
