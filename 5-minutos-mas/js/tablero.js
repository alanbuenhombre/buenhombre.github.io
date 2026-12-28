// Tablero digital: números de siete segmentos, tacómetro, turbo y navegación. Tinta roja encendida, etiquetas crema, dorado solo para lo especial.
const NS = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
//    a
//  f   b
//    g
//  e   c
//    d
export const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', Y: 'bcdfg', A: 'abcefg', N: 'abcef', G: 'acdef', O: 'abcdef', ' ': '' };
const LET = 'abcdefg';
export function formas(W, H, t, g) { // siete piezas con las puntas en diagonal y las esquinas recogidas, como las letras del pin
  const c = t * .62, m = H / 2, h = c / 2, q = t / 2, P = (a) => 'M' + a.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z', fx = (a) => a.map(([x, y]) => [W - x, y]), fy = (a) => a.map(([x, y]) => [x, H - y]);
  const a = [[c + g, 0], [W - c - g, 0], [W - h - g, h], [W - t - g, t], [t + g, t], [h + g, h]], f = [[0, c + g], [h, h + g], [t, t + g], [t, m - q - g * .4], [q * .55, m - g * 1.1], [0, m - g * 1.9]];
  return [a, fx(f), fx(fy(f)), fy(a), fy(f), f, [[q * .8 + g, m], [t + g, m - q], [W - t - g, m - q], [W - q * .8 - g, m], [W - t - g, m + q], [t + g, m + q]]].map(P);
}
// n: cuántas cifras; s: signos fijos, {posición: ':' | '.'}
export function cifras(caja, n, W, H, t, sep = {}) {
  const inc = .16, e = t * .85, d = formas(W, H, t, t * .11), svg = el('svg', { class: 'c7', 'aria-hidden': 'true' }); let x = 0; const D = [];
  const G = el('g', { transform: `translate(${(H * inc).toFixed(1)} 0) skewX(${(-Math.atan(inc) * 57.3).toFixed(2)})` }, svg);
  for (let i = 0; i < n; i++) {
    const g = el('g', { transform: `translate(${x.toFixed(1)} 0)` }, G); D.push({ s: d.map((p) => el('path', { d: p }, g)), v: null }); x += W + e;
    const s = sep[i]; if (s) { const r = t * .5; for (const y of s === ':' ? [H * .3, H * .7] : [H - r]) el('rect', { class: 'p', x: (x + (s === '.' ? 0 : r * .3)).toFixed(1), y: (y - r).toFixed(1), width: r * 2, height: r * 2, rx: r * .5 }, G); x += r * 2.6 + e * .6; }
  }
  svg.setAttribute('viewBox', `0 0 ${(x - e + H * inc).toFixed(1)} ${H}`); caja.prepend(svg); let u = null;
  return (v) => { v = String(v).padStart(n, ' ').slice(-n); if (v === u) return; u = v; for (let i = 0; i < n; i++) { const o = D[i], k = v[i]; if (o.v === k) continue; o.v = k; const on = SEG[k] ?? ''; for (let j = 0; j < 7; j++) o.s[j].setAttribute('class', on.includes(LET[j]) ? 'e' : ''); } };
}
// barras que crecen como en el tacómetro de la referencia; las dos últimas revoluciones van en dorado
export function barras(caja, n, W, H) {
  const svg = el('svg', { class: 'bs', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), p = W / n, B = []; let u = -1;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), h = H * (.2 + .8 / (1 + Math.exp(-(k - .45) * 7))); B.push(el('rect', { x: (i * p).toFixed(2), y: (H - h).toFixed(2), width: (p * .8).toFixed(2), height: h.toFixed(2), rx: p * .16 }, svg)); if (k > .84) B[i].dataset.z = 1; }
  caja.append(svg);
  return (v) => { const q = Math.round(v * n); if (q === u) return; u = q; B.forEach((b, i) => b.setAttribute('class', i < q ? (b.dataset.z ? 'o' : 'e') : '')); };
}
// carga del turbo: tacos de huella de llanta, los mismos del pin
export function huella(caja, n) {
  const w = 12, H = 14, svg = el('svg', { class: 'hu', viewBox: `0 0 ${n * w + 4} ${H}`, 'aria-hidden': 'true' }), B = []; let u = -1;
  for (let i = 0; i < n; i++) B.push(el('path', { d: `M${i * w} 0h8l6 ${H / 2}l-6 ${H / 2}h-8l6-${H / 2}z` }, svg)); caja.append(svg);
  return (v) => { const q = Math.round(v * n); if (q === u) return; u = q; B.forEach((b, i) => b.setAttribute('class', i < q ? 'e' : '')); };
}
// navegación: la pista como ruta sobre una cuadrícula de calles
export function navegador(cv, PTS) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, X = (x) => W / 2 + x * 1.92, Z = (z) => H / 2 + (z - 2) * 1.9, R = '#ff3527';
  const f = document.createElement('canvas'); f.width = W; f.height = H; const g = f.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const via = new Path2D(); PTS.forEach(([x, z], i) => (i ? via.lineTo(X(x), Z(z)) : via.moveTo(X(x), Z(z)))); via.closePath();
  g.strokeStyle = 'rgba(255,70,50,.30)'; g.lineWidth = 1.5; g.beginPath(); for (let i = -6; i < 14; i++) { g.moveTo(i * 34, 0); g.lineTo(i * 34 - 46, H); } for (let i = 0; i < 9; i++) { g.moveTo(0, i * 32 - 14); g.lineTo(W, i * 32 + 10); } g.stroke();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 22; g.stroke(via); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(20,4,6,.6)'; g.lineWidth = 12; g.stroke(via); g.strokeStyle = R; g.lineWidth = 5.5; g.stroke(via);
  return (autos, yo, t) => {
    c.clearRect(0, 0, W, H); c.drawImage(f, 0, 0);
    for (const q of autos) if (q !== yo) { c.beginPath(); c.arc(X(q.x), Z(q.z), 6, 0, 7); c.fillStyle = '#1a0608'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = '#f1ebda'; c.stroke(); }
    c.save(); c.translate(X(yo.x), Z(yo.z)); c.rotate(Math.PI - yo.yaw); c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.lineWidth = 5; c.strokeStyle = '#1a0608'; c.stroke(); c.fillStyle = '#ffc95a'; c.fill(); c.restore();
  };
}
