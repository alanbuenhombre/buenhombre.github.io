// Sonido de la carrera: archivos de a/sonidos.json (motor, turbo y golpes de DRIFTWAY); lo que no tenga archivo se sintetiza.
let C, M, mus, vz, crudas, VO = {}, eng, noise, on = true;
export function iniciar() {
  if (C) { C.resume(); return; }
  C = new (window.AudioContext || window.webkitAudioContext)(); M = C.createDynamicsCompressor(); M.threshold.value = -14; const g = C.createGain(); g.gain.value = .85; M.connect(g).connect(C.destination); M.g = g;
  noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  mus = C.createGain(); mus.gain.value = 0; pas = C.createBiquadFilter(); pas.type = 'lowpass'; pas.frequency.value = 20000; pas.Q.value = .8; mus.connect(pas).connect(M); vz = C.createGain(); vz.gain.value = 1.15; vz.connect(M); decodifica(); decFrases(); decCancion();
  const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 2; const G = C.createGain(); G.gain.value = 0; f.connect(G).connect(M);
  const o = [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 2.02, .16]].map(([t, k, v]) => { const x = C.createOscillator(), q = C.createGain(); x.type = t; q.gain.value = v; x.connect(q).connect(f); x.start(); return [x, k]; });
  const n = C.createBufferSource(); n.buffer = noise; n.loop = true; const nf = C.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .6; const ng = C.createGain(); ng.gain.value = 0; n.connect(nf).connect(ng).connect(M); n.start();
  eng = { f, G, o, nf, ng };
  decSonidos();
}
let cruS = null, acel = null; const SF = {}, BU = {}, BUCLE = ['motor', 'turbo-sostenido', 'derrape'];
export const cargarSonidos = () => fetch('a/sonidos.json').then((r) => r.json()).then((j) => { cruS = j; decSonidos(); }).catch(() => {});
function decSonidos() { if (!C || !eng || !cruS) return; const j = cruS; cruS = null; for (const k in j) C.decodeAudioData(bytes(j[k])).then((b) => { SF[k] = b; if (BUCLE.includes(k)) { const n = C.createBufferSource(), g = C.createGain(); n.buffer = b; n.loop = true; g.gain.value = 0; n.connect(g).connect(M); n.start(); BU[k] = { n, g }; } }).catch(() => {}); }
function suena(k, v = 1, r = 1) { if (!C || !SF[k]) return null; const n = C.createBufferSource(), g = C.createGain(); n.buffer = SF[k]; n.playbackRate.value = r; g.gain.value = v; n.connect(g).connect(M); n.start(); return { n, g }; }
function acelera(k, v) { const x = suena(k, v); if (!x) return false; frena(.05); acel = x; return true; } // un solo acelerón a la vez
export function frena(f = .15) { if (!acel) return; const t = C.currentTime; acel.g.gain.setTargetAtTime(0, t, f); acel.n.stop(t + f * 6); acel = null; }
// Onomatopeyas japonesas (audio de Alan). Si no cargan, el juego sigue sin ellas.
export const cargarVoces = () => fetch('a/voces.json').then((r) => r.json()).then((j) => { crudas = j; decodifica(); }).catch(() => {});
function decodifica() { if (!C || !crudas) return; const j = crudas; crudas = null; for (const k in j) C.decodeAudioData(Uint8Array.from(atob(j[k]), (c) => c.charCodeAt(0)).buffer).then((b) => { VO[k] = b; }).catch(() => {}); }
// Frases (voz «Murdock», audio de Alan). El juego habla en japonés y se lee en español; para que hable en español, IDIOMA = 'es'.
const IDIOMA = 'ja'; let cruF = null, frFin = 0, frN = null; const FV = {};
export const cargarFrases = () => fetch(`a/frases-${IDIOMA}.json`).then((r) => r.json()).then((j) => { cruF = j; decFrases(); }).catch(() => {});
function decFrases() { if (!C || !cruF) return; const j = cruF; cruF = null; for (const k in j) C.decodeAudioData(bytes(j[k])).then((b) => { FV[k] = b; }).catch(() => {}); }
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
export const listas = () => !!FV.listo && !!FV.cinco && (!!can || sinCan);
export const largo = (k) => (FV[k] ? FV[k].duration - .55 : 0);
export function callar() { if (!C) return; const t = C.currentTime; if (frN) { frN.g.gain.setTargetAtTime(0, t, .03); frN = null; } frFin = 0; }
export function frase(k) { if (!C || !FV[k]) return 0; callar(); const n = C.createBufferSource(), g = C.createGain(), t = C.currentTime; if (vozA && vozA.fin > t) vozA.g.gain.setTargetAtTime(0, t, .04); n.buffer = FV[k]; g.gain.value = 1.1; n.connect(g).connect(vz); n.start(); frN = { g }; frFin = t + largo(k); agacha(.3, largo(k)); return largo(k); }
function agacha(k, d) { if (!activo) return; const t = C.currentTime, n = nivel(); mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(n * k, t, .03); mus.gain.setTargetAtTime(n, t + d, .18); }
const toma = {}; export const hay = (k) => !!VO[k]; // dos tomas de cada voz, por turnos
let vozA; export function voz(k, v = 1) { if (!C || !VO[k]) return; if (C.currentTime < frFin) v *= .35; const o = VO[k + '2'] && (toma[k] = !toma[k]) ? VO[k + '2'] : VO[k], n = C.createBufferSource(), g = C.createGain(), t = C.currentTime; if (vozA && vozA.fin > t) vozA.g.gain.setTargetAtTime(0, t, .04); n.buffer = o; n.playbackRate.value = .96 + Math.random() * .09; g.gain.value = v; n.connect(g).connect(vz); n.start(); vozA = { g, fin: t + n.buffer.duration }; if (v > .6 && t > frFin) agacha(.62, n.buffer.duration * .7); }
export function silencio(v) { on = !v; if (M) M.g.gain.setTargetAtTime(v ? 0 : .85, C.currentTime, .05); }
// revoluciones según la marcha: lo mismo que se oye es lo que marca el tacómetro
export const giro = (v) => (v < 7 ? v / 7 : v < 13 ? (v - 7) / 6 * .8 + .2 : Math.min(1.25, (v - 13) / 10 + .3));
export function motor(v, turbo, aire, vivo, derr) {
  if (!C) return; const t = C.currentTime, g = giro(v), hz = 62 + g * 95 + (turbo ? 45 : 0) + (aire ? 50 : 0);
  eng.o.forEach(([x, k]) => x.frequency.setTargetAtTime(hz * k, t, .05)); eng.f.frequency.setTargetAtTime(350 + v * 48 + (turbo ? 1100 : 0), t, .06); eng.G.gain.setTargetAtTime(vivo && !BU.motor ? .10 : 0, t, .1);
  const bu = (k, v, r) => { const b = BU[k]; if (b) { b.g.gain.setTargetAtTime(v, t, .08); b.n.playbackRate.setTargetAtTime(r, t, .07); } };
  bu('motor', vivo ? .30 + Math.min(.12, v * .005) : 0, .62 + g * .62 + (turbo ? .22 : 0) + (aire ? .28 : 0)); bu('turbo-sostenido', vivo && turbo ? .42 : 0, 1.1 + (aire ? .15 : 0)); bu('derrape', vivo && derr ? .4 : 0, .92 + v * .006); if (!vivo) frena(); derr = derr && !BU.derrape;
  eng.nf.frequency.setTargetAtTime(derr ? 2100 : 500 + v * 45, t, .08); eng.ng.gain.setTargetAtTime(vivo ? (aire ? .015 : v * .0022 + (derr ? .05 : 0)) + (turbo && !BU['turbo-sostenido'] ? .06 : 0) : 0, t, .06);
}
function ton(f0, f1, d, v, type = 'sine', when = 0, out = M) { if (!C) return; const t = C.currentTime + when, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function rui(f, q, d, v, type = 'bandpass', when = 0, out = M, f1) { if (!C) return; const t = C.currentTime + when, n = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); n.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(b).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + d + .02); }
let ult = 0;
export const fx = {
  madera(v = .5) { const t = performance.now(); if (t - ult < 28) return; ult = t; const f = 420 + Math.random() * 700; ton(f, f * .8, .07, .22 * v, 'triangle'); rui(f * 2.2, 3, .05, .5 * v); },
  golpe(v = 1) { if (suena(v > .85 ? 'choque' : 'roce', Math.min(.95, .22 + v * .5), .94 + Math.random() * .12)) v *= .45; ton(130, 42, .28, .7 * v); rui(700, .7, .22, .55 * v); rui(2600, 2, .08, .3 * v); },
  pines() { if (!suena('pines', .8)) fx.golpe(.8); },
  arranca() { acelera('aceleron', .38); },
  caida(v = 1) { frena(.1); if (suena('caida', Math.min(.9, .3 + v * .5))) return; ton(95, 36, .3, .8 * v); rui(240, .8, .18, .6 * v); },
  turbo() { if (acelera('turbo', .38)) return; rui(400, .8, .7, .4, 'bandpass', 0, M, 3800); ton(180, 720, .35, .12, 'sawtooth'); },
  lanza() { if (acelera('lanza', .45)) return; rui(300, .7, 1.1, .6, 'bandpass', 0, M, 5200); ton(90, 900, .8, .16, 'sawtooth'); },
  lento() { ton(300, 60, .9, .28); rui(1800, .8, 1., .22, 'lowpass', 0, M, 180); },
  nota(i) { const f = 523.25 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][i] / 12); ton(f, f, .55, .26); ton(f * 4, f * 4, .12, .08); rui(3800, 3, .03, .25); },
  interruptor() { rui(2400, 3, .02, .5); ton(210, 90, .05, .3, 'square'); },
  clic() { ton(880, 1320, .07, .10, 'square'); rui(5000, 2, .03, .16); },
  punto(k = 0) { [0, 4, 7].forEach((n, i) => ton(660 * 2 ** ((n + k) / 12), 660 * 2 ** ((n + k) / 12), .16, .09, 'triangle', i * .05)); },
  cuenta(f) { ton(f ? 1046 : 523, f ? 1046 : 523, f ? .55 : .16, .28, 'square'); },
  final() { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => ton(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), .5, .13, 'triangle', i * .085)); },
};
let sig = 0, paso = 0, activo = false; const BPM = 148, S16 = 60 / BPM / 4;
/* Música: «Five More Minutes» (canción de Alan). 96 BPM. Los cortes de la canción mandan: el primer golpe de bajo cae en el «¡Ya!»,
   en el salto entra una pausa sin bajo y el golpe vuelve justo cuando el camión aterriza. Si no carga, suena la base sintetizada. */
const GOLPES = [10.275, 42.775, 50.275], PAUSAS = [0, 39.65, 47.85], VUELTA = [12.775, 57.775]; let cruC = null, can = null, sinCan = false, cN = null, cT = 0, cP = 0, pas = null;
export const cargarCancion = () => fetch('a/cancion.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((s) => { cruC = s; decCancion(); }).catch(() => { sinCan = true; });
function decCancion() { if (!C || !cruC) return; const s = cruC; cruC = null; C.decodeAudioData(s).then((b) => { can = b; }).catch(() => { sinCan = true; }); }
const nivel = () => (can ? .74 : .62);
export function donde() { if (!cN) return cP; let p = cP + (C.currentTime - cT); if (p > VUELTA[1]) p = VUELTA[0] + ((p - VUELTA[1]) % (VUELTA[1] - VUELTA[0])); return p; }
function corta(f = .03) { if (!cN) return; const t = C.currentTime; cP = donde(); cN.g.gain.setTargetAtTime(0, t, f); cN.n.stop(t + f * 6 + .05); cN = null; }
function toca(p) { corta(.012); const n = C.createBufferSource(), g = C.createGain(); n.buffer = can; n.loop = true; n.loopStart = VUELTA[0]; n.loopEnd = VUELTA[1]; n.connect(g).connect(mus); g.gain.value = 1; n.start(0, Math.max(0, p)); cN = { n, g }; cP = Math.max(0, p); cT = C.currentTime; }
export function preludio(seg) { if (!C || !can) return; activo = true; mus.gain.cancelScheduledValues(C.currentTime); mus.gain.setTargetAtTime(nivel(), C.currentTime, .08); pas.frequency.setTargetAtTime(20000, C.currentTime, .05); toca(GOLPES[0] - seg); }
export function musica(v, sigue = false) { if (!C) return; const t = C.currentTime; if (v) { if (can) { if (!sigue) { if (!cN || Math.abs(donde() - GOLPES[0]) > .06) toca(GOLPES[0]); } else if (!cN) toca(cP); } else if (!activo) { sig = t + .05; paso = 0; } } activo = v; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(v ? nivel() : 0, t, v ? .05 : .12); pas.frequency.cancelScheduledValues(t); if (v) pas.frequency.setTargetAtTime(20000, t, .05); else corta(.12); }
export const vuelo = (k) => { if (can && activo) toca(PAUSAS[1 + (k % 2)]); };
export const golpe = (k) => { if (can && activo) toca(GOLPES[1 + (k % 2)]); };
export function sordina(d) { if (!C || !pas) return; const t = C.currentTime; pas.frequency.cancelScheduledValues(t); pas.frequency.setTargetAtTime(420, t, .02); pas.frequency.setTargetAtTime(20000, t + d, .25); } // explosión: la canción se oye como debajo del agua
export function apaga() { if (!C) return; const t = C.currentTime; if (cN) { cN.n.playbackRate.setValueAtTime(1, t); cN.n.playbackRate.linearRampToValueAtTime(.35, t + 1.1); } mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(0, t + .5, .25); const n = cN; cN = null; cP = 0; if (n) n.n.stop(t + 2); activo = false; } // derrota: se frena como un casete
export function compas(int) { // base: bombo, caja, platillo, bajo y golpes de sinte; sube con la intensidad
  if (!C || !activo || can) return; if (sig < C.currentTime - .3) sig = C.currentTime + .02;
  while (sig < C.currentTime + .14) {
    const w = sig - C.currentTime, p = paso % 16, bar = Math.floor(paso / 16), raiz = [0, 0, 3, -2][Math.floor(bar / 2) % 4], hz = (n) => 55 * 2 ** ((n + raiz) / 12);
    if (p % 4 === 0 || (p === 14 && bar % 2)) ton(150, 42, .16, .75, 'sine', w, mus);
    if (p === 4 || p === 12 || (bar % 4 === 3 && p > 12)) { rui(1900, .7, .14, .42, 'bandpass', w, mus); ton(210, 120, .09, .22, 'triangle', w, mus); }
    if (p % 2 === 0) rui(8200, 1, p % 4 === 2 ? .09 : .03, .13, 'highpass', w, mus); if (int > .5) rui(9500, 1, .02, .07, 'highpass', w, mus);
    const b = [0, -1, 0, 12, -1, 0, 0, -1, 0, -1, 10, 12, -1, 0, 7, 5][p]; if (b > -1) { ton(hz(b), hz(b), .11, .27, 'sawtooth', w, mus); ton(hz(b) / 2, hz(b) / 2, .13, .3, 'square', w, mus); }
    if (bar % 4 > 1 || int > .5) { const m = [24, 0, 0, 27, 0, 0, 31, 0, 29, 0, 0, 27, 0, 24, 0, 22][p]; if (m) { ton(hz(m), hz(m), .20, .10, 'square', w, mus); ton(hz(m) * 1.483, hz(m) * 1.483, .13, .055, 'square', w, mus); } }
    if (p % 4 === 2) for (const n of [0, 3, 7, 10]) { const q = hz(n + 24); ton(q * 1.004, q, .16, .026, 'sawtooth', w, mus); }
    if (p === 0 && bar % 8 === 0) rui(5200, .5, .9, .22, 'highpass', w, mus);
    sig += S16; paso++;
  }
}
