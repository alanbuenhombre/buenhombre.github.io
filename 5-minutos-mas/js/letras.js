// Letras encendidas: relleno con degradado y barrido, franja caliente, borde luminoso. Entran en contorno,
// se encienden letra por letra y salen rotas en bloques. Lo comparten las onomatopeyas y la cuenta regresiva.
import { SEG, formas } from './tablero.js';
// [sombra del relleno, medio, encendido, borde, resplandor]
const TINTA = [
  ['#8f8472', '#f1ebda', '#ffffff', '#fffdf4', 'rgba(255,120,80,.55)'], // crema: roces y derrapes
  ['#8a5408', '#f0ac2c', '#fff3c4', '#ffe6a6', 'rgba(255,170,40,.65)'], // dorado: choques contra algo
  ['#7d0a12', '#ee2a27', '#ffdca0', '#ffeeda', 'rgba(255,60,40,.95)'], // rojo encendido: lo más fuerte
  ['#a8121b', '#f6d9c4', '#ffffff', '#ffffff', 'rgba(255,60,44,.75)'], // crema sobre rojo: turbo y saltos
];
const az = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export class Letrero {
  // d: trazos por letra; xs: dónde empieza cada una; w,h: medida del dibujo; an: ancho en pantalla; base: true enciende abajo (números), false en el centro (palabras)
  constructor(d, xs, w, h, an, k, { base = false, esq = 0, m = 30 } = {}) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), e = this.e = an / (w + m * 2) * dpr, W = this.W = Math.ceil((w + m * 2) * e), H = this.H = Math.ceil((h + m * 2) * e), T = TINTA[k]; this.n = d.length; this.xs = xs; this.m = m; this.w = w;
    this.cv = lienzo(W, H); this.cv.style.width = an + 'px'; this.cv.style.height = H / dpr + 'px'; this.x = this.cv.getContext('2d');
    const P = d.map((s) => new Path2D(s)), pon = (c) => { c.setTransform(e, 0, esq * e, e, m * e, m * e); c.lineJoin = 'round'; return c; };
    // relleno
    const f = lienzo(W, H), c = pon(f.getContext('2d')); const g = c.createLinearGradient(0, -8, 0, h + 8); (base ? [[0, T[0]], [.34, T[1]], [.70, T[1]], [.86, T[2]], [1, '#fff6e0']] : [[0, T[0]], [.22, T[1]], [.46, T[2]], [.60, T[2]], [.80, T[1]], [1, T[0]]]).forEach(([p, q]) => g.addColorStop(p, q)); c.fillStyle = g; P.forEach((p) => c.fill(p));
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const pa = Math.max(1.5, e * 1.7); for (let x = 0, i = 0; x < W; x += pa, i++) { const r = az(i + w), y0 = az(i * 3.1) * H * .5; c.fillStyle = r > .5 ? `rgba(255,255,255,${(r - .5) * .34})` : `rgba(20,0,6,${(.5 - r) * .62})`; c.fillRect(x, base ? 0 : y0, pa, base ? H * (.45 + az(i * 7.7) * .42) : H * (.3 + az(i * 5.3) * .5)); }
    c.fillStyle = 'rgba(10,0,4,.13)'; for (let y = 0; y < H; y += pa * 2) c.fillRect(0, y, W, pa * .8); pon(c); c.strokeStyle = T[3]; c.lineWidth = 3.4; P.forEach((p) => c.stroke(p)); // borde por dentro
    // encendido completo: sombra oscura para que se lea sobre todo, resplandor y relleno
    const l = this.lleno = lienzo(W, H), q = pon(l.getContext('2d')); q.strokeStyle = 'rgba(12,2,6,.82)'; q.lineWidth = 13; P.forEach((p) => q.stroke(p)); q.fillStyle = 'rgba(12,2,6,.82)'; P.forEach((p) => q.fill(p)); q.setTransform(1, 0, 0, 1, 0, 0); q.shadowColor = T[4]; q.shadowBlur = m * e * .62; q.drawImage(f, 0, 0); q.shadowBlur = m * e * .2; q.drawImage(f, 0, 0);
    const b = this.contorno = lienzo(W, H), u = pon(b.getContext('2d')); u.strokeStyle = 'rgba(12,2,6,.55)'; u.lineWidth = 5; P.forEach((p) => u.stroke(p)); u.strokeStyle = T[3]; u.lineWidth = 1.7; P.forEach((p) => u.stroke(p));
    const v = this.blanco = lienzo(W, H), z = pon(v.getContext('2d')); z.fillStyle = T[2]; z.shadowColor = T[4]; z.shadowBlur = m * e * .8; P.forEach((p) => z.fill(p));
    this.or = [...Array(this.n).keys()].sort((a, b) => az(a * 9 + w) * 1.6 + a * .8 - az(b * 9 + w) * 1.6 - b * .8);
  }
  // roto: 0 entero, 1 deshecho en bloques; luz: 0..1 cuántas letras van encendidas; s: semilla del cuadro
  pinta(luz, roto, s, alfa = 1) {
    const { x, W, H, e, m } = this; x.clearRect(0, 0, W, H); x.globalAlpha = alfa;
    if (luz < 1) { const o = this.aux ||= lienzo(W, H), c = o.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(this.contorno, 0, 0);
      this.or.forEach((i, k) => { const v = luz * (this.n + 1) - k; if (v <= 0) return; const a = Math.max(0, (m + this.xs[i] - (i ? 1 : m)) * e), b = i + 1 < this.n ? (m + this.xs[i + 1] - 1) * e : W; c.clearRect(a, 0, b - a, H); c.drawImage(v < .9 ? this.blanco : this.lleno, a, 0, b - a, H, a, 0, b - a, H); }); this.corta(o, roto, s); }
    else this.corta(this.lleno, roto, s); x.globalAlpha = 1;
  }
  corta(im, r, s) {
    const { x, W, H } = this; if (r <= .01) { x.drawImage(im, 0, 0); return; } const F = 15, h = Math.ceil(H / F), C = 9, a = Math.ceil(W / C);
    for (let j = 0; j < F; j++) { const cen = 1 - Math.abs(j / (F - 1) - .5) * 2, k = az(j * 3.7 + s), d = (k - .5) * W * .30 * r * (.35 + cen) * (k > .3 ? 1 : .15); for (let i = 0; i < C; i++) { if (az(i * 5.1 + j * 11.3 + s) < r * r * .85) continue; const q = az(i + j * 7 + s) > .8 ? h * (az(i * 2 + s) > .5 ? 1 : -1) * r : 0; x.drawImage(im, i * a, j * h, a, h, i * a + d, j * h + q, a, h); } }
  }
}
// La cuenta: los mismos números de siete segmentos del tablero, enteros y nítidos, con la luz de las letras:
// prenden desde abajo, quedan calientes en la base y les pasa un brillo. Nada de cortes.
export class Numero {
  constructor(txt, alto, oro) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w0 = 96, h0 = 118, m = 30, paso = w0 + 22, w = paso * txt.length - 22 + h0 * .16, e = this.e = alto / h0 * dpr, W = this.W = Math.ceil((w + m * 2) * e), H = this.H = Math.ceil((h0 + m * 2) * e), T = TINTA[oro ? 1 : 2], F = formas(w0, h0, 26, 2.9); this.m = m * e;
    this.cv = lienzo(W, H); this.cv.style.width = W / dpr + 'px'; this.cv.style.height = H / dpr + 'px'; this.x = this.cv.getContext('2d');
    const si = [], no = []; [...txt].forEach((l, i) => F.forEach((d, k) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([1, 0, -.16, 1, i * paso + h0 * .16, 0])); ((SEG[l] || '').includes('abcdefg'[k]) ? si : no).push(p); }));
    const pon = (c) => { c.setTransform(e, 0, 0, e, m * e, m * e); c.lineJoin = 'round'; return c; }, b = this.apagado = lienzo(W, H), u = pon(b.getContext('2d')); u.fillStyle = 'rgba(22,5,8,.34)'; no.concat(si).forEach((p) => u.fill(p)); u.strokeStyle = 'rgba(255,238,218,.30)'; u.lineWidth = 1.4; si.forEach((p) => u.stroke(p));
    const f = this.tinta = lienzo(W, H), c = pon(f.getContext('2d')), g = c.createLinearGradient(0, 0, 0, h0); (oro ? [[0, '#e8a020'], [.5, '#ffc24d'], [.82, '#ffe9a8'], [1, '#fffbe8']] : [[0, '#c4131a'], [.42, '#ff3527'], [.76, '#ff6a3c'], [.92, '#ffc58a'], [1, '#fff3dc']]).forEach(([p, q]) => g.addColorStop(p, q)); c.fillStyle = g; si.forEach((p) => c.fill(p)); c.strokeStyle = '#fff0dc'; c.lineWidth = 2.4; si.forEach((p) => c.stroke(p));
    const l = this.lleno = lienzo(W, H), q = l.getContext('2d'); q.shadowColor = 'rgba(12,2,6,.85)'; q.shadowBlur = 7 * e; q.shadowOffsetY = 3 * e; q.drawImage(f, 0, 0); q.shadowOffsetY = 0; q.shadowColor = T[4]; q.shadowBlur = 22 * e; q.drawImage(f, 0, 0); this.aux = lienzo(W, H);
  }
  pinta(luz, brillo = -1) { // luz: hasta dónde ha subido; brillo: posición de la franja que lo recorre (-1 sin franja)
    const { x, W, H, m } = this; x.clearRect(0, 0, W, H); x.drawImage(this.apagado, 0, 0); const y = luz >= 1 ? 0 : Math.round(H - m * .4 - (H - m * .8) * luz); if (luz > 0) x.drawImage(this.lleno, 0, y, W, H - y, 0, y, W, H - y);
    const banda = (g) => { const a = this.aux.getContext('2d'); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W, H); a.drawImage(this.tinta, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = g; a.fillRect(0, 0, W, H); x.drawImage(this.aux, 0, 0); };
    if (luz > 0 && luz < 1) { const h = H * .16, g = x.createLinearGradient(0, y - h * .1, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.12, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,240,215,0)'); banda(g); }
    if (brillo >= 0 && brillo <= 1) { const c = (W + H) * brillo - H * .3, d = H * .16, g = x.createLinearGradient(c - d, 0, c + d, d * .9); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,252,240,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); banda(g); }
  }
}
