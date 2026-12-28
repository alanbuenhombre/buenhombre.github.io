// Los niveles, en orden. Cada uno se escapa a otro cuarto de la casa y se baja solo cuando se va a jugar.
// `abre` trae su módulo (js/niveles/…): mientras no exista, el nivel se ve en el tablero como «en camino».
import { tr } from './idioma.js';
export const NIVELES = [
  { n: 1, nombre: 'El cuarto', frase: 'Ya apagaron la luz. Tres vueltas más y a dormir.', abre: () => import('./niveles/cuarto.js') },
  { n: 2, nombre: 'La cocina', frase: 'El camión se escapó. Que no se entere nadie.' },
  { n: 3, nombre: 'El baño', frase: '' },
  { n: 4, nombre: 'La sala', frase: '' },
  { n: 5, nombre: 'El pasillo', frase: '' },
];
for (const d of NIVELES) { d.nombre = tr(d.nombre); d.frase = tr(d.frase); }
const lee = (k) => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } }, pone = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin memoria: se juega igual */ } };
const llave = (n) => (n === 1 ? 'cinco-mejor-2' : 'cinco-mejor-n' + n); // el récord del primero conserva su llave de siempre
export const record = (n) => lee(llave(n));
export function anota(n, t) { const r = record(n); if (!r || t < r) pone(llave(n), t); return r; } // devuelve el récord que había
let sesion = 1; // por si el navegador no guarda nada
export const abierto = () => Math.max(sesion, lee('cinco-abierto'));
export function ganar(n) { if (n >= NIVELES.length || abierto() > n) return false; sesion = n + 1; pone('cinco-abierto', n + 1); return true; } // true solo la primera vez
export const jugable = (n) => n <= abierto() && !!NIVELES[n - 1]?.abre;
