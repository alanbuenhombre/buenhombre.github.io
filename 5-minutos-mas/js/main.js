import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as CANNON from 'cannon-es';
import * as K from './pista.js';
import LT from './letreros.js';
import { Letrero, Numero } from './letras.js';
import * as S from './sonido.js';
import { cifras, barras, huella, navegador } from './tablero.js';
import { EN, tr, trTodo, cambiar } from './idioma.js';
import { NIVELES, record, anota, abierto, ganar, jugable } from './niveles.js';
import { bomba, punta } from './bombas.js';
import { Glitch } from './glitch.js';
import { Taller } from './taller.js';
import { Lente, SOL, uni, dinamico, horneado, madera, tapete } from './luz.js';

const $ = (i) => document.getElementById(i), cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt)), angd = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a);
const Q = new URLSearchParams(location.search), TEST = Q.has('prueba');
const tactil = matchMedia('(pointer:coarse)').matches || /[?&]tactil/.test(location.search), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CAL = { msaa: tactil ? 0 : 4, dpr: Math.min(devicePixelRatio, tactil ? 1.25 : 1.5), refl: tactil ? 512 : 1024, pelo: tactil ? 4 : 9, n: tactil ? 6 : 10, nd: tactil ? 14 : 26, sombra: tactil ? 1024 : 2048 };
if (Q.has('dpr')) CAL.dpr = +Q.get('dpr'); if (Q.has('msaa')) CAL.msaa = +Q.get('msaa');
const VUELTAS = 3, G = 30;

const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NoToneMapping;
const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .08, 420); cam.layers.enable(1);
const L = new Lente(R, CAL); L.u.uExp.value = 2.7;
const GL = new Glitch(L), GP = new THREE.Vector3(); L.extra = (r, e, c) => GL.aplica(r, e, c, est === 'taller' ? TA.centro : GP.set(jug.x, jug.y + .95, jug.z), calmo);
const A = {}, Z = new THREE.Group(); E.add(Z); let NV = null, nv = 1; // Z: todo lo del nivel en curso; NV: su módulo; nv: su número

/* ---------- Carga ---------- */
const BAR = huella($('bar'), 9); for (const e of document.querySelectorAll('section button em:not(#bar)')) huella(e, 3)(1); BAR(0); const BAN = huella($('nb'), 9); let hechos = 0, total = 1; const av = (p) => { total++; return p.then((x) => { hechos++; BAR(hechos / total); BAN(hechos / total); return x; }); };
const tl = new THREE.TextureLoader(), tx = (u, srgb = true) => av(tl.loadAsync('a/' + u)).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; });
const gl = new GLTFLoader(), bin = async (u) => {
  const r = await fetch('a/' + u + '.gz'); if (!r.ok) throw new Error(u + ' ' + r.status);
  const b = await r.arrayBuffer(), c = new Uint8Array(b, 0, 2); if (c[0] !== 0x1f || c[1] !== 0x8b) return b;
  if (self.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js'); return gunzipSync(new Uint8Array(b)).buffer;
}, glb = (u) => av(bin(u)).then((b) => gl.parseAsync(b, ''));
const hdr = (u) => av(bin(u)).then((b) => { const d = new HDRLoader().parse(b), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; return t; });
const malla = async () => { await MeshoptDecoder.ready; gl.setMeshoptDecoder(MeshoptDecoder); return glb(NV.malla); };
// Parte una malla grande en parcelas del cuarto para no dibujar lo que queda fuera de cámara.
function parcelas(o) {
  const g = o.geometry, p = g.attributes.position, I = g.index.array, NX = 6, NZ = 5, b = Array.from({ length: NX * NZ }, () => []), v = new THREE.Vector3(); o.updateWorldMatrix(true, false);
  const cel = new Uint8Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); cel[i] = cl(Math.floor((v.x + 65) / 130 * NX), 0, NX - 1) + NX * cl(Math.floor((v.z + 55) / 110 * NZ), 0, NZ - 1); }
  for (let i = 0; i < I.length; i += 3) b[cel[I[i]]].push(I[i], I[i + 1], I[i + 2]);
  for (const t of b) { if (!t.length) continue; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(t); const bx = new THREE.Box3(); for (const i of t) bx.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(q, o.material); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.renderOrder = o.renderOrder; m.name = o.name + '_p'; Z.add(m); }
  o.removeFromParent();
}
// Trae un nivel: su módulo, su malla, su luz y sus texturas. No toca lo que está en pantalla hasta tener todo.
async function bajar(n) {
  hechos = 0; total = 1; NV = (await NIVELES[n - 1].abre()).default; nv = n; const T = {}, k = Object.keys(NV.tex);
  const [w, cu, env] = await Promise.all([av(fetch('a/' + NV.datos).then((r) => r.json())), malla(), hdr(NV.panorama), ...k.map((i) => tx(...NV.tex[i]).then((t) => { T[i] = t; }))]); return { w, cu, env, T };
}
function soltar() { // libera la memoria del nivel anterior
  Z.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.getRenderTarget) o.getRenderTarget().dispose(); for (const m of [o.material].flat()) if (m) { for (const t of [m.map, m.normalMap, m.emissiveMap]) if (t) t.dispose(); m.dispose(); } });
  Z.clear(); for (const u of [uni.tInd, uni.tSol]) if (u.value) u.value.dispose(); if (A.amb) A.amb.dispose(); A.piso = A.tap = null; TREN.ri = null; TREN.c.length = 0; TREN.s = 0; SU.length = PE.length = 0; for (const f in FORMAS) FORMAS[f].u = 0;
  for (const p of P.d) p.t = 0; MK.a.array.fill(0); MK.a.needsUpdate = true; while (PZ.length) E.remove(PZ.pop().m); while (ON.length) ON.pop().e.remove(); nav = null; evt = 0;
}
function montar({ w, cu, env, T }) {
  K.cargar(w, NV); K.preparar();
  uni.tInd.value = T.ind; uni.tSol.value = T.sol; uni.uMInd.value = w.ind; uni.uMSol.value = w.sol; uni.uRef.value.set(...w.ref); uni.uSolC.value.set(.30, .48, 1).multiplyScalar(3.4 * .4593 / Math.PI);
  const pm = new THREE.PMREMGenerator(R); { // reflejos algo más neutros, para que los blancos se lean blancos
    const D = THREE.DataUtils, d = env.image.data, half = d instanceof Uint16Array; for (let i = 0; i < d.length; i += 4) { const g = half ? D.fromHalfFloat : (v) => v, x = [g(d[i]), g(d[i + 1]), g(d[i + 2])], l = (x[0] + x[1] + x[2]) / 3; for (let k = 0; k < 3; k++) { const v = mix(l * [.92, .97, 1.18][k], x[k], .42); d[i + k] = half ? D.toHalfFloat(Math.min(v, 6e4)) : v; } } env.needsUpdate = true; }
  env.mapping = THREE.EquirectangularReflectionMapping; A.amb = pm.fromEquirectangular(env); E.environment = A.amb.texture; env.dispose(); pm.dispose();
  const an = Math.min(8, R.capabilities.getMaxAnisotropy());
  cu.scene.updateMatrixWorld(true); const pone = []; cu.scene.traverse((o) => { if (o.isMesh) pone.push(o); });
  for (const o of pone) {
    let n = o.name; for (let p = o; p; p = p.parent) if (NV.horneadas[p.name] || p.name === 'vitral' || p.name === 'bombillos') { n = p.name; break; }
    const nm = o.material.name;
    if (NV.horneadas[n]) { const [r, s, rel] = NV.horneadas[n], q = rel && T[rel]; for (const t of [T[n], q]) if (t) { t.flipY = false; t.needsUpdate = true; t.anisotropy = 4; } o.material = horneado(T[n], w[n], r, s, q); if (NV.sinSombra.includes(n)) o.castShadow = false; }
    else if (n === 'vitral') { const c = o.material.color.clone(); o.material = new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: .42, roughness: .08, clearcoat: 1, emissive: c, emissiveIntensity: .05, side: THREE.DoubleSide, depthWrite: false }); o.renderOrder = 2; }
    else { const c = o.material.color.clone(); const v = nm.startsWith('luz'), f = nm.startsWith('bom') ? 8 : v ? (nm.includes('7dffc4') ? .5 : .95) : 4.2; if (!v) c.lerp(new THREE.Color(1, 1, 1), .10); o.material = new THREE.MeshBasicMaterial({ color: c.multiplyScalar(f), side: THREE.DoubleSide }); }
    Z.attach(o); if (o.geometry.index && o.geometry.index.count > 30000 && n !== 'envolvente' && n !== 'dino') parcelas(o);
  }
  NV.decorar({ THREE, Z, A, K, T, CAL, an, uni, mix, madera, tapete }); if (w.riel) tren(w.riel); mundoFisico(); for (const a of AU) FW.addBody(a.b); colocar();
}
async function cargar() {
  const [datos, ju, calca] = await Promise.all([bajar(1), glb('juguetes.glb'), tx('calca.png'), S.cargarSonidos(), S.cargarVoces(), S.cargarFrases(), void S.cargarCancion()]);
  // luna
  const s = A.sol = new THREE.DirectionalLight(new THREE.Color(.30, .48, 1), 3.4); s.castShadow = true; s.shadow.mapSize.set(CAL.sombra, CAL.sombra); Object.assign(s.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = 4; E.add(s, s.target);
  const f = A.faro = new THREE.SpotLight(0xffe9c8, 150, 46, .50, .75, 1.75); f.castShadow = true; f.shadow.mapSize.set(CAL.sombra / 2, CAL.sombra / 2); f.shadow.camera.near = .5; f.shadow.bias = -.002; E.add(f, f.target);
  A.freno = new THREE.PointLight(0xff1420, 0, 9, 2); E.add(A.freno); A.neon = new THREE.PointLight(0x2450ff, 9, 7, 2); E.add(A.neon);
  A.set1 = new THREE.PointLight(0xffd9b0, 0, 16, 2); A.set2 = new THREE.PointLight(0xff3d9a, 0, 16, 2); E.add(A.set1, A.set2);
  modelos(ju.scene, calca); efectos(); autos(); montar(datos);
}
// Cambio de nivel: se apaga la luz, sale el rótulo mientras baja y se vuelve a encender en el cuarto nuevo.
let cambiando = false;
async function irNivel(n, corre) {
  if (cambiando) return; if (n === nv) { if (corre) empezar(); return; } cambiando = true; const d = NIVELES[n - 1], r = $('niv'), de = nv, dNV = NV;
  clearTimeout(fT1); clearTimeout(fT2); S.callar(); S.musica(false); S.motor(0, 0, 0, false); $('nm').textContent = d.nombre; NID(n); BAN(0); r.hidden = false; r.classList.remove('v'); void r.offsetWidth; r.classList.add('v'); const voz = corre ? frase('nivel') : 0, ya = new Promise((k) => setTimeout(k, Math.max(corre ? 1.6 : .7, voz + .3) * 1000)); // la frase se dice completa
  try { const [datos] = await Promise.all([bajar(n), ya]); est = 'carga'; soltar(); montar(datos); parrilla(); fc.yaw = jug.yaw; est = 'titulo'; $('fin').hidden = true; selector(n); if (corre) empezar(); else { inicio(); $('tit').hidden = false; } }
  catch (e) { console.error(e); if (NV !== dNV && est !== 'carga') { NV = dNV; nv = de; } aviso(EN ? `${d.nombre} didn’t load. Try again` : 'No cargó ' + d.nombre + '. Intenta otra vez', 'p'); selector(nv); }
  L.u.uFade.value = 1; r.classList.remove('v'); setTimeout(() => { r.hidden = true; }, 350); cambiando = false;
}

/* ---------- Modelos ---------- */
const MOD = {};
function modelos(sc, calca) {
  const mats = {}, pin = (m) => { if (mats[m.name]) return mats[m.name]; const n = m.name, p = n.startsWith('pintura') || n === 'llama' || n === 'naranja';
    const q = new THREE.MeshPhysicalMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, clearcoat: p ? 1 : n === 'vidrio_negro' ? 1 : 0, clearcoatRoughness: .08, envMapIntensity: 1 });
    if (n === 'faro' || (n === 'plata' && false)) { q.emissive.set(0xfff0d0); q.emissiveIntensity = 6; } if (n === 'stop') { q.emissive.set(0xff1010); q.emissiveIntensity = 3.2; } if (n === 'ambar') { q.emissive.set(0xff7a00); q.emissiveIntensity = 1.2; q.transparent = true; q.opacity = .92; A.ambar = q; }
    if (n === 'niebla') { q.emissive.set(0xffb020); q.emissiveIntensity = 1.1; } if (n === 'filete' || n === 'llama') { q.polygonOffset = true; q.polygonOffsetFactor = n === 'llama' ? -3 : -2; }
    return mats[n] = dinamico(q); };
  sc.updateMatrixWorld(true);
  for (const o of [...sc.children]) { o.traverse((m) => { if (m.isMesh) { m.material = pin(m.material); m.castShadow = m.receiveShadow = true; } }); o.position.set(0, 0, 0); MOD[o.name] = o; }
  const dec = dinamico(new THREE.MeshPhysicalMaterial({ map: calca, transparent: true, roughness: .5, clearcoat: .35, clearcoatRoughness: .4, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.06, .6625), dec); d.position.set(s * .5585, 1.152, -.625); d.rotation.y = s * Math.PI / 2; d.receiveShadow = true; MOD.camion.add(d); }
  const pil = new THREE.CircleGeometry(.05, 24), pim = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1212).multiplyScalar(3), polygonOffset: true, polygonOffsetFactor: -2 }); // pilotos: crecen al frenar
  for (const x of [-.42, -.255, .255, .42]) { const d = new THREE.Mesh(pil, pim); d.position.set(x, .42, -1.893); d.rotation.y = Math.PI; d.name = 'stop'; MOD.camion.add(d); }
}

/* ---------- Partículas, destellos, marcas ---------- */
const P = { n: 900, i: 0 }, F = { n: 60 }, MK = { n: 900, i: 0 };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function efectos() {
  const g = new THREE.BufferGeometry(), f = (n) => new THREE.BufferAttribute(new Float32Array(P.n * n), n).setUsage(THREE.DynamicDrawUsage);
  P.p = f(3); P.c = f(4); P.s = f(1); P.d = Array.from({ length: P.n }, () => ({ t: 0 })); g.setAttribute('position', P.p); g.setAttribute('color', P.c); g.setAttribute('aS', P.s);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 color;attribute float aS;varying vec4 vC;uniform float h;void main(){vC=color;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aS*h/max(-m.z,.3),h*.5);vC*=smoothstep(1.,4.8,-m.z);}', fragmentShader: 'varying vec4 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=(1.-r)*(1.-r);gl_FragColor=vC*a;}' });
  P.m = m; const o = new THREE.Points(g, m); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 5; E.add(o);
  // destellos de faros, pilotos y luces bajo el carro
  const fg = new THREE.PlaneGeometry(1, 1), fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 v;varying vec3 c;varying float k;void main(){v=uv*2.-1.;c=instanceColor;k=instanceMatrix[3][3];mat4 M=instanceMatrix;gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying vec3 c;void main(){float r=dot(v,v);if(r>1.)discard;float a=pow(1.-r,3.6);gl_FragColor=vec4(c*a,1.);}' });
  F.m = new THREE.InstancedMesh(fg, fm, F.n); F.m.setColorAt(0, new THREE.Color()); F.m.frustumCulled = false; F.m.renderOrder = 4; F.m.layers.set(1); E.add(F.m); F.k = 0;
  // polvo en el haz de luna
  const dn = tactil ? 160 : 420, dg = new THREE.BufferGeometry(), dp = new Float32Array(dn * 3); for (let i = 0; i < dn * 3; i++) dp[i] = Math.random(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, h: P.m.uniforms.h }, vertexShader: `uniform float uT,h,uMSol;uniform sampler2D tSol;uniform vec3 uSolC;varying float a;void main(){vec3 b=vec3(26.,14.,26.);vec3 p=position*b+vec3(sin(uT*.3+position.y*40.),sin(uT*.2+position.x*30.),cos(uT*.25+position.z*50.))*.6;p=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition;
      vec2 q=p.xz+vec2(-.35,.9)*max(p.y,0.)/.5;vec3 s=texture2D(tSol,vec2((q.x+65.)/130.,1.-(q.y+55.)/110.)).rgb;float l=(s*s*uMSol/uSolC).b;vec4 m=viewMatrix*vec4(p,1.);a=(.12+l)*smoothstep(.6,2.5,-m.z)*smoothstep(14.,8.,-m.z)*step(.1,p.y);gl_Position=projectionMatrix*m;gl_PointSize=.035*h/max(-m.z,.4)*(1.+position.x);}`, fragmentShader: 'varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(.35,.5,1.)*a*(1.-r)*.5,1.);}' });
  const dq = new THREE.Points(dg, dm); dq.frustumCulled = false; dq.layers.set(1); E.add(dq);
  // marcas de llanta
  const mg = new THREE.BufferGeometry(); MK.p = new THREE.BufferAttribute(new Float32Array(MK.n * 18), 3).setUsage(THREE.DynamicDrawUsage); MK.a = new THREE.BufferAttribute(new Float32Array(MK.n * 6), 1).setUsage(THREE.DynamicDrawUsage); mg.setAttribute('position', MK.p); mg.setAttribute('a', MK.a);
  const mm = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(0.004,.004,.006,v);}' })); mm.frustumCulled = false; mm.renderOrder = 1; mm.layers.set(1); E.add(mm);
}
function part(x, y, z, vx, vy, vz, s, vida, r, g, b, a, grav = 0, crece = 0, fr = 0) { const i = P.i = (P.i + 1) % P.n; Object.assign(P.d[i], { x, y, z, vx, vy, vz, s, t: vida, T: vida, r, g, b, a, grav, crece, fr }); }
function chispas(x, y, z, n, f = 1, c = [6, 3.2, 1]) { for (let i = 0; i < n; i++) part(x, y, z, rnd(-6, 6) * f, rnd(1, 9) * f, rnd(-6, 6) * f, rnd(.03, .08), rnd(.25, .7), ...c, 0, 22); }
function polvo(x, y, z, n, f = 1, c = [.10, .10, .13]) { for (let i = 0; i < n; i++) part(x + rnd(-.5, .5), y + .1, z + rnd(-.5, .5), rnd(-2.5, 2.5) * f, rnd(.3, 1.8) * f, rnd(-2.5, 2.5) * f, rnd(.4, .9), rnd(.4, .9), c[0], c[1], c[2], .28, -.4, 2.2, 2.5); }
const TREN = { s: 0, v: 9.5, c: [] };
function tren(ri) {
  const L_ = [0]; for (let i = 1; i <= ri.length; i++) { const a = ri[i - 1], b = ri[i % ri.length]; L_.push(L_[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2])); } TREN.ri = ri; TREN.L = L_; TREN.T = L_[ri.length];
  const f = (c, r = .3) => dinamico(new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: .1 })), bl = f(0xe9e6df), az = f(0x1f45d6), ne = f(0x16171b, .5), lu = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, .62) }), fr = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.4, 5) }), rj = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .1, .1) });
  const bx = (g, m, w, h, l, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); g.add(o); };
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); bx(g, bl, 1.7, 1.35, 4.1, 0, 1.0, 0); bx(g, az, 1.74, .22, 4.12, 0, .62, 0); bx(g, ne, 1.4, .3, 3.5, 0, .18, 0); bx(g, ne, 1.5, .12, 3.8, 0, 1.73, 0); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) bx(g, lu, .03, .5, .56, s * .865, 1.18, (k - 2) * .76);
    if (i === 0) { bx(g, ne, 1.4, .55, .04, 0, 1.2, 2.06); bx(g, fr, .26, .14, .05, -.5, .72, 2.07); bx(g, fr, .26, .14, .05, .5, .72, 2.07); } if (i === 5) { bx(g, ne, 1.4, .55, .04, 0, 1.2, -2.06); bx(g, rj, .22, .1, .05, -.5, .75, -2.07); bx(g, rj, .22, .1, .05, .5, .75, -2.07); } Z.add(g); TREN.c.push(g); }
}
const enRiel = (s, o) => { s = ((s % TREN.T) + TREN.T) % TREN.T; let i = 0, j = TREN.ri.length; while (j - i > 1) { const m = (i + j) >> 1; if (TREN.L[m] <= s) i = m; else j = m; } const a = TREN.ri[i], b = TREN.ri[(i + 1) % TREN.ri.length], f = (s - TREN.L[i]) / (TREN.L[i + 1] - TREN.L[i]); return o.set(a[0] + (b[0] - a[0]) * f, a[1], a[2] + (b[2] - a[2]) * f); };
function pasoTren(dt) { if (!TREN.ri) return; TREN.s += TREN.v * dt; TREN.c.forEach((g, i) => { const s = TREN.s - i * 4.45; enRiel(s + 1.4, _a); enRiel(s - 1.4, _b); g.position.set((_a.x + _b.x) / 2, _a.y, (_a.z + _b.z) / 2); g.rotation.y = Math.atan2(_a.x - _b.x, _a.z - _b.z); }); }
function pasoPart(dt) {
  const p = P.p.array, c = P.c.array, s = P.s.array;
  for (let i = 0; i < P.n; i++) { const o = P.d[i]; if (o.t <= 0) { s[i] = 0; continue; } o.t -= dt; o.vy -= o.grav * dt; const k = Math.exp(-o.fr * dt); o.vx *= k; o.vy *= k; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < .05 && o.grav > 0) { o.y = .05; o.vy *= -.4; } const u = Math.max(0, o.t / o.T); p[i * 3] = o.x; p[i * 3 + 1] = o.y; p[i * 3 + 2] = o.z; const e = o.grav > 0 ? u : u * u * sm(1, .85, u); c[i * 4] = o.r * e; c[i * 4 + 1] = o.g * e; c[i * 4 + 2] = o.b * e; c[i * 4 + 3] = o.a * e; s[i] = o.s * (1 + o.crece * (1 - u)); }
  P.p.needsUpdate = P.c.needsUpdate = P.s.needsUpdate = true;
}
const _col = new THREE.Color();
function luzq(pos, dirN, sx, sy, yaw, r, g, b, plano) { if (F.k >= F.n) return; if (plano) { _e.set(-Math.PI / 2, 0, 0); _q.setFromEuler(_e); _q.premultiply(new THREE.Quaternion().setFromAxisAngle(_c.set(0, 1, 0), yaw)); } else _q.copy(cam.quaternion); _m.compose(pos, _q, _b.set(sx, sy, 1)); F.m.setMatrixAt(F.k, _m); F.m.setColorAt(F.k++, _col.setRGB(r, g, b)); }
function marca(o, k, x, z, a) { // cinta corta entre el punto anterior y el actual
  const l = o.mk[k]; if (l && a > 0) { const dx = x - l[0], dz = z - l[1], d = Math.hypot(dx, dz); if (d < .18) return; if (d < 2) { const nx = -dz / d * .10, nz = dx / d * .10, y = K.suelo(x, z, .3) + .015, i = MK.i = (MK.i + 1) % MK.n, q = l[3] || [l[0] + nx, l[1] + nz, l[0] - nx, l[1] - nz], w = [x + nx, z + nz, x - nx, z - nz]; const v = [q[0], y, q[1], q[2], y, q[3], w[2], y, w[3], q[0], y, q[1], w[2], y, w[3], w[0], y, w[1]]; MK.p.array.set(v, i * 18); MK.a.array.set([l[2], l[2], a, l[2], a, a], i * 6); MK.p.needsUpdate = MK.a.needsUpdate = true; o.mk[k] = [x, z, a, w]; return; } }
  o.mk[k] = a > 0 ? [x, z, a, null] : null;
}

/* ---------- Física de lo suelto ---------- */
let FW; const SU = [], FORMAS = {}, PAL = [0xc9a06a, 0x1b1c1f, 0xb98d58, 0x1f45d6, 0xd8d3c6, 0xc4642c, 0x8d9096, 0xefece4];
function mundoFisico() {
  FW = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0), allowSleep: true }); FW.solver.iterations = 6; FW.broadphase = new CANNON.SAPBroadphase(FW); FW.defaultContactMaterial.friction = .35; FW.defaultContactMaterial.restitution = .25;
  const est = (sh, x, y, z, q) => { const b = new CANNON.Body({ mass: 0, shape: sh }); b.position.set(x, y, z); if (q) b.quaternion.setFromEuler(...q); FW.addBody(b); };
  est(new CANNON.Plane(), 0, .1, 0, [-Math.PI / 2, 0, 0]);
  for (const [x, z, hx, hz, a, h] of K.CAJAS) if (hx) est(new CANNON.Box(new CANNON.Vec3(hx, h / 2, hz)), x, h / 2, z, [0, a, 0]);
  for (const [x, z, r, h] of K.CIRC) est(new CANNON.Cylinder(r, r, h, 8), x, h / 2, z);
  for (const [x, z, hx, hz] of [[-66, 0, 1, 60], [66, 0, 1, 60], [0, -56, 70, 1], [0, 56, 70, 1]]) est(new CANNON.Box(new CANNON.Vec3(hx, 20, hz)), x, 20, z);
  { const [x, y, z, hx, hy, hz] = NV.salto.bloque; est(new CANNON.Box(new CANNON.Vec3(hx, hy, hz)), x, y, z); }
  if (FORMAS.cubo) return; // las piezas sueltas se hacen una sola vez y pasan de un nivel a otro
  const N = { cubo: [90, () => new CANNON.Box(new CANNON.Vec3(.75, .75, .75)), 1.2], tabla: [16, () => new CANNON.Box(new CANNON.Vec3(1.5, .375, .75)), 1.2], cilindro: [12, () => new CANNON.Cylinder(.6, .6, 1.9, 12), 1.1], domino: [22, () => new CANNON.Box(new CANNON.Vec3(.65, 1.2, .21)), .7], bolo: [10, () => new CANNON.Cylinder(.34, .45, 2.9, 10), .8], bomba: [12, () => new CANNON.Sphere(1), 1], cono: [14, () => new CANNON.Cylinder(.12, .5, 1.33, 10), .3] };
  const vacia = (im, n) => { for (let i = 0; i < n; i++) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); im.setColorAt(i, _col.set(0xffffff)); } E.add(im); return im; };
  const mp = dinamico(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 }));
  for (const [k, [n, fo, masa]] of Object.entries(N)) {
    if (k === 'bomba') { FORMAS[k] = { n, fo, masa, u: 0, im: [vacia(bomba(n), n)] }; continue; }
    const src = []; MOD[k].updateMatrixWorld(true); MOD[k].traverse((m) => m.isMesh && src.push(m)); FORMAS[k] = { n, fo, masa, u: 0, im: src.map((m) => { const im = new THREE.InstancedMesh(m.geometry, k === 'cono' ? m.material : mp, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return vacia(im, n); }) };
  }
}
function suelta(k, x, y, z, yaw = 0, col = 0xffffff, esc = 1, grupo = null, s = 0) {
  const f = FORMAS[k]; if (f.u >= f.n) return null; const b = new CANNON.Body({ mass: f.masa * esc ** 3, shape: esc === 1 ? f.fo() : new CANNON.Sphere(esc), linearDamping: k === 'bomba' ? .08 : .22, angularDamping: .25, allowSleep: true, sleepSpeedLimit: .5, sleepTimeLimit: .4 });
  b.position.set(x, y, z); b.quaternion.setFromEuler(0, yaw, 0); const o = { k, b, i: f.u++, esc, casa: [x, y, z, yaw], grupo, s, tocado: false }; b.o = o; FW.addBody(b); b.sleep(); f.im.forEach((m) => { m.setColorAt(o.i, _col.set(col)); m.instanceColor.needsUpdate = true; }); SU.push(o);
  b.addEventListener('collide', (e) => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 2.5 && jug) { const d = Math.hypot(b.position.x - jug.x, b.position.z - jug.z); if (d < 26) S.fx.madera(cl(v / 16, .1, 1) * cl(1.3 - d / 26, .1, 1)); } }); return o;
}
const PE = []; // bombas gigantes, guardadas hasta la sorpresa del nivel
const grandes = (l) => l.forEach((r) => { const o = suelta('bomba', 0, -40, 0, 0, 0xffffff, r); o.b.mass = 9; o.b.updateMassProperties(); o.oculto = true; PE.push(o); });
function colocar() { NV.colocar({ K, suelta, PAL, grandes }); }
function reponer(o) { const b = o.b, [x, y, z, w] = o.casa; b.position.set(x, y, z); b.quaternion.setFromEuler(0, w, 0); b.velocity.setZero(); b.angularVelocity.setZero(); o.tocado = false; if (o.k === 'bomba') { o.oculto = false; o.me = 1; } b.sleep(); }
function pasoSueltos(dt) {
  for (const o of SU) { const f = FORMAS[o.k], b = o.b; _a.set(o.esc, o.esc, o.esc); if (o.oculto) _a.set(0, 0, 0); const li = !b.sleepState && b.interpolatedPosition.distanceTo(b.position) < 1; _m.compose(_b.copy(li ? b.interpolatedPosition : b.position), _q.copy(li ? b.interpolatedQuaternion : b.quaternion), _a); for (const m of f.im) m.setMatrixAt(o.i, _m); if (o.k === 'bomba' && !o.oculto) encendida(o, dt); }
  for (const k in FORMAS) for (const m of FORMAS[k].im) m.instanceMatrix.needsUpdate = true;
}

// la mecha: se consume y titila más rápido entre más cerca esté el camión
function encendida(o, dt) {
  const p = o.b.position, d = Math.hypot(p.x - jug.x, p.z - jug.z), ce = 1 - sm(5, 40, d), at = FORMAS.bomba.im[0].aB; if (o.det > 0 && (o.det -= dt) <= 0) { revienta(o); return; }
  o.me = Math.min(o.me ?? 1, mix(1, .4, ce)); if (d > 60) o.me = 1; o.fa = (o.fa || o.i) + dt * mix(3, 17, ce); const br = ce * (calmo ? .5 : .5 + .5 * Math.sin(o.fa)); at.setXY(o.i, o.me, br); at.needsUpdate = true; if (d > 48) return;
  punta(o.me, _c).applyMatrix4(_m); const tm = .85 + Math.random() * .3; luzq(_c, 0, .95 * tm, .95 * tm, 0, 3.2, 1.25, .28); luzq(_b.set(p.x, K.suelo(p.x, p.z, 0) + .05, p.z), 0, o.esc * 4.4, o.esc * 4.4, 0, .34 + br * .5, .035, .02, true);
  if (Math.random() < dt * 70) part(_c.x, _c.y, _c.z, rnd(-2.2, 2.2), rnd(.6, 3.4), rnd(-2.2, 2.2), rnd(.03, .07), rnd(.12, .34), 6, 3.4, 1.1, 0, 12); if (Math.random() < dt * 9) part(_c.x, _c.y + .1, _c.z, rnd(-.2, .2), rnd(.7, 1.3), rnd(-.2, .2), rnd(.12, .22), rnd(.5, .9), .16, .15, .18, .2, -.5, .5);
}
function revienta(o) { // la bomba estalla y vuelve a su sitio en la siguiente vuelta
  const b = o.b, { x, y, z } = b.position; o.oculto = true; o.tocado = true; o.det = 0; fuego(x, y, z, 22 + o.esc * 10 | 0); chispas(x, y, z, 40, 1.6); polvo(x, y * .5, z, 14, 2.6, [.05, .045, .06]);
  for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2, v = 15 * o.esc; part(x, K.suelo(x, z, 0) + .25, z, Math.cos(q) * v, .3, Math.sin(q) * v, .5, .34, 2.6, .5, .1, .3, 0, 2.6, 5); }
  b.position.set(x, -60, z); b.velocity.setZero(); b.angularVelocity.setZero(); b.sleep(); onda(x, z, 5 + o.esc * 2.4, 15, o);
}

/* ---------- Carros ---------- */
// Cada carrito: medidas (ax ejes, tr trocha, r llanta, at punta trasera, ay pilotos, ey escape, la largo para el choque, dc distancia de cámara),
// ritmo como rival (hz) y manejo en tus manos (mj): vel punta, ace arranque, gir giro, gd giro en derrape, ag agarre, ad agarre en derrape,
// tur fuerza del turbo, gas consumo del turbo, sal agarre fuera de la vía, res golpe que aguanta. `ba`: lo que se lee en el taller, de 1 a 10.
const DEF = [
  { k: 'camion', n: 'Camión', m: 'camion', w: 'rueda_camion', ax: [-.92, .62], tr: .52, r: .29, cb: .06, neon: [.10, .22, 1.6], pz: [.9, .10, .03], hz: .985, at: 2.24, ay: .50, ey: .28, la: 1, co: .15, cj: [.78, 1.75], dc: 0, fr: 'El de siempre. Aguanta los golpes y no se queja.', ba: [7, 6, 7, 7], mj: { vel: 1, ace: 1, gir: 2.8, gd: 3.35, ag: 12, ad: 2.5, tur: 1, gas: 1, sal: .62, res: 17.5 } },
  { k: 'cupe', n: 'Cupé', m: 'cupe', w: 'rueda_cupe', ax: [-.70, .72], tr: .47, r: .25, neon: [1.5, .08, .42], hz: 1.0, at: 1.45, ay: .64, ey: .45, la: .72, co: 0, cj: [.62, 1.32], dc: -.45, fr: 'El más rápido. Patina con solo mirarlo.', ba: [9, 5, 10, 5], mj: { vel: 1.05, ace: .84, gir: 2.75, gd: 3.6, ag: 9.5, ad: 1.9, tur: .97, gas: 1.12, sal: .52, res: 14.5 } },
  { k: 'cuatro', n: 'Todoterreno', m: 'cuatro', w: 'rueda_cuatro', ax: [-.70, .70], tr: .52, r: .36, neon: [.05, 1.0, .9], hz: .975, at: 1.45, ay: .64, ey: .45, la: .72, co: 0, cj: [.62, 1.32], dc: -.3, fr: 'Sale disparado y no le importa el tapete.', ba: [6, 10, 4, 6], mj: { vel: .95, ace: 1.38, gir: 2.95, gd: 3.05, ag: 15, ad: 3.4, tur: 1, gas: 1, sal: .88, res: 18.5 } },
  { k: 'volqueta', n: 'Volqueta', m: 'volqueta', w: 'rueda_volqueta', ax: [-.58, .62], tr: .44, r: .31, neon: [1.4, .55, .06], hz: .955, at: 1.45, ay: .64, ey: .45, la: .72, co: 0, cj: [.62, 1.32], dc: -.35, fr: 'Lenta para arrancar. Con turbo, cuidado.', ba: [6, 4, 6, 10], mj: { vel: .985, ace: .78, gir: 2.65, gd: 3.3, ag: 12, ad: 2.6, tur: 1.09, gas: .74, sal: .66, res: 20 } }];
for (const d of DEF) { d.n = tr(d.n); d.fr = tr(d.fr); }
const AU = []; let jug;
function autos() {
  DEF.forEach((d, i) => {
    const g = new THREE.Group(), cu = new THREE.Group(); g.add(cu); cu.add(MOD[d.m]); if (d.k === 'camion') { cu.add(MOD.sirena); MOD.camion.traverse((o) => { if (o.name === 'stop') (d.stop ||= []).push(o); }); }
    const ru = []; for (const z of d.ax) for (const s of [-1, 1]) { const p = new THREE.Group(), e = MOD[d.w].clone(); if (s < 0) e.rotation.y = Math.PI; const giro = new THREE.Group(); giro.add(e); p.add(giro); p.position.set(s * d.tr, d.r, z); p.rotation.order = 'YXZ'; p.rotation.z = s * (d.cb || 0); g.add(p); ru.push({ p, giro, d: z > 0, s }); }
    g.scale.setScalar(1.18); E.add(g); const b = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Box(new CANNON.Vec3(d.cj[0], .8, d.cj[1])), allowSleep: false });
    const a = { id: i, d, g, cu, ru, b, mk: [], x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, vf: 0, vl: 0, w: 0, rg: 0, yaw: 0, v: 0, st: 0, thr: 1, br: 0, aire: 0, tur: 1, roll: 0, pit: 0, sq: 0, sqv: 0, giro: 0, muerto: 0, escudo: 0, prog: 0, idx: 0, lap: 0, lat: 0, der: 0, cargaT: .35, imp: 0, lane: 0, cd: {} };
    b.addEventListener('collide', (e) => golpeSuelto(a, e)); AU.push(a);
  }); const g = guardado(); ponCarro(Math.max(0, DEF.findIndex((d) => d.k === g)));
}
const guardado = () => { try { return localStorage.getItem('cinco-carro'); } catch (e) { return null; } };
// El elegido pasa a ser el número 0, el del jugador; los otros tres corren como rivales.
function ponCarro(k) {
  AU.sort((a, b) => (b.d === DEF[k]) - (a.d === DEF[k]) || DEF.indexOf(a.d) - DEF.indexOf(b.d)); AU.forEach((a, i) => { a.id = i; a.pr = a.si = null; }); if (jug) GL.desmarca(jug.g); jug = AU[0]; GL.marca(jug.g);
  try { localStorage.setItem('cinco-carro', DEF[k].k); } catch (e) { /* sin memoria: vuelve el camión */ } $('cq').textContent = jug.d.n;
}
function despierta() { // los juguetes duermen hasta que un carro se acerca
  for (const o of SU) if (o.b.sleepState && !o.oculto) for (const a of AU) if (Math.abs(a.x - o.b.position.x) < 5.5 && Math.abs(a.z - o.b.position.z) < 5.5) { o.b.wakeUp(); o.b.aabbNeedsUpdate = true; break; }
}
function onda(x, z, r, f, salvo) { // empuja lo suelto alrededor de un golpe fuerte
  for (const o of SU) { if (o.oculto || o === salvo) continue; const b = o.b, dx = b.position.x - x, dz = b.position.z - z, d = Math.hypot(dx, dz); if (d > r) continue; if (o.k === 'bomba' && f >= 15) { o.det ||= .10 + d * .03; continue; } const k = f * (1 - d / r) / Math.max(1, b.mass * .7), n = Math.max(d, .3); b.wakeUp(); b.velocity.x += dx / n * k; b.velocity.z += dz / n * k; b.velocity.y += k * rnd(.4, .9); b.angularVelocity.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); o.tocado = true; }
}
function fuego(x, y, z, n) { for (let i = 0; i < n; i++) part(x, y, z, rnd(-7, 7), rnd(1, 9), rnd(-7, 7), rnd(.25, .8), rnd(.2, .5), ...(i % 4 ? [3.4, .75, .08] : i % 8 ? [5, 3, .9] : [.12, .09, .1]), .55, -3, 2.4, 3); }
const bolera = { t: 0, n: 0 };
function golpeSuelto(a, e) {
  const o = e.body.o; if (!o || o.oculto || a.muerto > 0) return; const v = Math.hypot(a.vx, a.vz), b = o.b, px = b.position.x, pz = b.position.z; if (v < 3 && o.k !== 'bomba') return;
  const nu = !o.tocado; o.tocado = true; const m = b.mass, k = v / 20;
  if (o.k === 'bomba') { // estalla y el carro vuela en pedazos
    const rel = Math.hypot(a.vx - b.velocity.x, a.vz - b.velocity.z);
    if (rel > 9 && !(a.escudo > 0)) { o.det ||= .001; fuego(a.x, a.y + .7, a.z, 14); if (a === jug) { if (est === 'carrera') lento(.28, .34); } explota(a, 'bola'); return; }
    b.velocity.x += a.vx * .5; b.velocity.z += a.vz * .5; return;
  }
  if (o.k === 'bolo') { // los pines salen volando y tumban a los vecinos
    if (nu || b.velocity.y < 1) { b.velocity.set(a.vx * rnd(.9, 1.45) + rnd(-6, 6) * k, rnd(8, 16) * k, a.vz * rnd(.9, 1.45) + rnd(-6, 6) * k); b.angularVelocity.set(rnd(-16, 16), rnd(-8, 8), rnd(-16, 16)); onda(px, pz, 3.4, 9 * k, o); chispas(px, 1.4, pz, 5, .8, [4, 4, 4.6]); }
    if (a === jug && est === 'carrera' && nu) { a.vx *= .985; a.vz *= .985; if (bolera.t <= 0) { bolera.t = .8; ono('pines', px, 2.4, pz); S.fx.pines(); vibra(40); hit = Math.max(hit, .4); } sac = Math.max(sac, .5); }
    return;
  }
  b.velocity.x += a.vx * rnd(.15, .5); b.velocity.z += a.vz * rnd(.15, .5); b.velocity.y += rnd(2, 9) * k * (m < 3 ? 1 : .3); b.angularVelocity.set(rnd(-9, 9) * k, rnd(-9, 9) * k, rnd(-9, 9) * k);
  if (nu) { const f = 1 - cl(m * .022, 0, .32); a.vx *= f; a.vz *= f; if (a === jug && est === 'carrera') { choquitos++; tRomp = .35; sac = Math.max(sac, .22 + k * .2); chispas(px, b.position.y, pz, 5, .7); polvo(px, .1, pz, 2); } }
}
let xiA = -1; function xilo() { const q = K.W.xilo, a = jug; if (!q || a.muerto > 0 || a.aire > .05 || Math.abs(a.z - q.z) > 3.4) { xiA = -1; return; } const i = Math.round((a.x + Math.sin(a.yaw) * 1.1 - q.x0) / q.d); if (i !== xiA && i >= 0 && i < q.n) { S.fx.nota(i); if (est === 'carrera') { puntos += 10; for (let k = 0; k < 5; k++) part(q.x0 + i * q.d, .25, a.z + rnd(-1.6, 1.6), rnd(-1, 1), rnd(2, 5), rnd(-1, 1), rnd(.06, .13), rnd(.3, .6), ...XC[i], .9, 9); } } xiA = i; }
const XC = [[3, .4, .2], [3, 1, .2], [3, 2.2, .3], [1.2, 2.6, .3], [.3, 2.4, 1], [.3, 1.8, 3], [.4, .7, 3], [1.8, .5, 3]];
function pasoBolera(dt) { xilo(); if (bolera.t <= 0) return; bolera.t -= dt; if (bolera.t > 0) return; let n = 0; for (const o of SU) if (o.k === 'bolo' && Math.hypot(o.b.position.x - o.casa[0], o.b.position.z - o.casa[2]) > 1) n++; if (n > 7) { sumar(1000, '¡Chuza!', 'p'); jug.cargaT = Math.min(1, jug.cargaT + .4); ono('chuza'); S.fx.final(); } else if (n) sumar(n * 60, n + (n > 1 ? (EN ? ' pins' : ' pines') : ' pin'), 'k'); }

/* ---------- Onomatopeyas: voz y letrero manga ---------- */
const ON = [], TONO = { gusha: 1, baki: 1, gatsun: 0, doga: 0, gotsun: 0, zugan: 2, explota: 2, bola: 2, muro: 1, toque: 0, saca: 1, pines: 0, chuza: 2, bloques: 0, turbo: 3, lanza: 3, derrape: 0, salto: 3, caida: 1, ruedan: 2, ultima: 2, meta: 3, gana: 2 }, GRAN = { explota: 1.3, bola: 1.35, chuza: 1.2, ultima: 1.1, meta: 1.25, gana: 1.2, toque: .55, bloques: .75, derrape: .72, caida: .72, turbo: .85 }, onT = {}; let onLado = 1, onU = -9; const SIEMPRE = new Set(['listos', 'ya', 'ultima', 'meta', 'gana']);
// Se oye en japonés y se lee en español, como subtítulo de cine. Las frases mandan sobre las onomatopeyas.
const FR = { listo: '¿Estás… preparado?', cinco: 'Solo te quedan… cinco minutos.', mama: 'De mamá… no se escapa nadie.', perdiste: 'Perdiste.', otra: '¿Otra vez…? ¿O a dormir?', dormir: 'A dormir. Ahora mismo.', noches: 'Buenas noches…', despierto: 'Todavía no puedo… dormirme.', sube: 'Subiste de nivel. …Magnífico.', nivel: 'Al siguiente nivel… Vamos.' }; trTodo(FR);
const SUB = { gusha: '¡Crunch!', baki: '¡Trac!', gatsun: '¡Tras!', doga: '¡Tun!', gotsun: '¡Cocotazo!', zugan: '¡Tremendo golpe!', explota: ['¡Cataplum!', '¡Adiós, llantas!'], bola: ['¡Buuum!', '¡Boom!'], muro: ['¡Crac!', '¡Cataplás!', '¡Chas!'], toque: ['¡Pum!', '¡Tan!', '¡Toc!'], saca: ['¡Toma!', '¡Tenga!', '¡Zas!'], pines: '¡Pácata!', chuza: '¡Chuza!', bloques: 'Catacrac, catacrac…', turbo: '¡Fiuuum!', lanza: '¡Ruuum!', derrape: '¡Ñiiic!', salto: '¡Boing!', caida: ['¡Plof!', '¡Cataplof!'], ruedan: '¡Ruedan bombas!', listos: 'En sus marcas…', ya: '¡Ya!', ultima: '¡Solo cinco minutos más!', meta: '¡Meta!', gana: '¡Lo logramos!' }; trTodo(SUB);
let frT = 0, frHasta = 0; const vS = {}, varia = (k) => { const l = SUB[k]; return Array.isArray(l) ? l[(vS[k] = (vS[k] ?? -1) + 1) % l.length] : l; }; function subtitulo(t, d, manda = false) { const n = performance.now(), e = $('sub'); if (!manda && n < frHasta) return; if (manda) frHasta = n + d * 1000; e.className = manda ? 'v' : 'v m'; e.textContent = t; clearTimeout(frT); frT = setTimeout(() => { e.className = manda ? '' : 'm'; }, d * 1000); }
function frase(k) { const d = S.frase(k); subtitulo(FR[k], Math.max(1.6, d + .35), true); return d; }
// Choques: no siempre suena la misma palabra. Se sacan de una bolsa según la fuerza, sin repetir hasta agotarla; las que no tienen voz grabada no entran.
const BOLSA = { suave: ['toque', 'gotsun', 'doga'], medio: ['muro', 'saca', 'baki', 'gatsun'], duro: ['muro', 'saca', 'gusha', 'zugan'] }, saco = { }; let ultC = '', nC = 0;
function crujido(h, x, y, z, vol) {
  if (uni.uT.value - onU < (nC % 3 === 2 ? 6 : 3.2)) return; const t = h < 8 ? 'suave' : h < 13 ? 'medio' : 'duro'; if (!saco[t]?.length) { const l = BOLSA[t].filter((k) => k === 'toque' || k === 'muro' || S.hay(k)); saco[t] = (l.length < 3 ? [...new Set([...l, 'toque', 'muro', 'saca'])] : l).sort(() => Math.random() - .5); }
  let i = saco[t].findIndex((k) => k !== ultC); if (i < 0) { saco[t] = null; return crujido(h, x, y, z, vol); } ultC = saco[t].splice(i, 1)[0]; nC++; onT[ultC] = 0; ono(ultC, x, y, z, vol); // cada tres, un descanso más largo: solo el golpe y el glitch
}
function ono(k, x, y, z, vol = 1, espera = 1.1) {
  // balance: un solo protagonista a la vez. Lo leve se espera; lo fuerte pasa; lo de la carrera (salida, última vuelta, meta) siempre se oye
  const ya = uni.uT.value, fijo_ = SIEMPRE.has(k), fuerte = TONO[k] >= 2; if (!fijo_ && ya - onU < (fuerte ? .7 : 2.4)) return; if (!fijo_ || k === 'ultima') onU = ya;
  if ((onT[k] || 0) > uni.uT.value) return; onT[k] = uni.uT.value + espera; S.voz(k, vol); subtitulo(varia(k), k === 'ultima' ? 1.9 : 1.1); if (k === 'listos' || k === 'ya') return; const [d, xs, w] = LT[k];
  let sx = .5, sy = .25; if (x !== undefined) { _a.set(x, y, z).project(cam); if (_a.z < 1) { sx = _a.x * .5 + .5; sy = .5 - _a.y * .5; } if (Math.abs(sx - .5) < .2) { onLado = -onLado; sx = .5 + onLado * .23; } sy = cl(sy - .1, .24, .56); } // nunca tapa la vía: se corre a un lado
  const an = Math.min(innerWidth * .46, Math.max(180, innerWidth * .25) * (GRAN[k] || 1) * Math.min(1.25, w / 330)), l = new Letrero(d, xs, w, 104, an, TONO[k]), e = l.cv; e.className = 'on'; e.setAttribute('aria-hidden', 'true');
  const mx = an / 2 / innerWidth + .02; e.style.left = cl(sx, Math.min(mx, .5), Math.max(1 - mx, .5)) * 100 + '%'; e.style.top = sy * 100 + '%'; $('onos').append(e); while (ON.length > 0) ON.shift().e.remove(); ON.push({ e, l, f: fuerte, t: GL.t > 0 && GL.amp > .6 ? -.12 : 0, r: (sx < .5 ? -1 : 1) * rnd(3, 7), d: k === 'ultima' ? 1.7 : .95 }); pinta1(ON.at(-1));
}
// contorno, letras que se encienden una por una, y salida en bloques: menos de un segundo en total
function pinta1(o) {
  const t = Math.max(0, o.t), f = o.d - t, s = calmo ? 1 : t < .07 ? 1.22 - t / .07 * .22 : 1 + (t - .07) * .05; o.e.style.transform = `translate(-50%,-50%) rotate(${calmo ? 0 : o.r}deg) scale(${s})`; o.e.style.opacity = o.t < 0 ? 0 : calmo ? Math.min(1, t / .1, f / .2) : 1;
  const luz = calmo ? 1 : cl((t - .03) / .20, 0, 1), roto = calmo ? 0 : f < .17 ? 1 - f / .17 : t < .05 ? .35 : 0, sem = Math.floor(t * 26), k = luz + ':' + (roto ? roto.toFixed(2) + sem : 0); if (k !== o.u) { o.u = k; o.l.pinta(luz, roto, sem); }
}
function pasoOnos(dt) { for (let i = ON.length; i--;) { const o = ON[i]; o.t += dt; if (o.t > o.d) { o.e.remove(); ON.splice(i, 1); } else pinta1(o); } }
function base(a, s, lat = 0) { s = ((s % K.N) + K.N) % K.N; const [v0, v1] = NV.salto.vacio; if (s > v0 && s < v1) { a.prog += v1 - s; s = v1; } const p = K.en(s, lat); Object.assign(a, { si: null, pr: null, x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, y: K.suelo(p.x, p.z, 0), idx: Math.floor(((s % K.N) + K.N) % K.N), aire: 0, giro: 0, saltoG: 0, imp: 0, vf: 0, vl: 0, w: 0, st: 0, mk: [] }); }
const VMAX = 18.5;
function curvaMax(i, n = 16) { let m = 0; for (let k = 2; k < n; k++) m = Math.max(m, Math.abs(K.CUR[(i + k) % K.N]) * (1 - k / n * .35)); return m; }
function piloto(a, dt) {
  const v = Math.hypot(a.vx, a.vz); let al = 3.2 + v * .34, lane = a.lane; const s = a.idx; const enR = s > NV.salto.tramo[0] && s < NV.salto.tramo[1]; if (enR) lane = cl(lane, -.8, .8);
  if (Math.random() < dt * .35) a.laneT = rnd(-1.9, 1.9);
  a.lane = damp(a.lane, a.laneT ?? 0, 1.2, dt);
  for (const o of AU) if (o !== a && !o.muerto) { const d = (o.prog - a.prog); if (d > 0 && d < 4.5 && Math.abs(o.lat - a.lat) < 1.4 && o.v < a.v + 1) a.laneT = o.lat > 0 ? o.lat - 2.2 : o.lat + 2.2; }
  const t = K.en(s + al, lane), des = Math.atan2(t.x - a.x, t.z - a.z), e = angd(des - a.yaw); a.st = damp(a.st, cl(-e * 2.6, -1, 1), 10, dt);
  const cu = curvaMax(s), lim = Math.sqrt(33 / Math.max(cu, .02)); const goma = 1 + cl((jug.prog - a.prog) / 60, -.14, .16); a.tope = Math.min(VMAX * 1.03, lim) * (a.id ? a.d.hz : a.d.mj.vel) * goma; a.tur = jug.prog - a.prog > 12 && cu < .03 && !enR ? 1.22 : 1; a.thr = v < a.tope * a.tur ? 1 : 0; a.br = v > a.tope * a.tur + 2.5 ? 1 : 0; a.dk = cu > .06 && v > 12;
}
function fisica(a, dt) {
  if (a.muerto > 0) { a.muerto -= dt; a.b.position.set(0, -50, 0); if (a.muerto <= 0) { a.g.visible = true; const v = 9; base(a, a.idx, 0); a.vx = Math.sin(a.yaw) * v; a.vz = Math.cos(a.yaw) * v; a.escudo = a.id ? 1.6 : 2.2; a.st = 0; if (a === jug) GL.dispara(1); } return; }
  a.escudo = Math.max(0, a.escudo - dt);
  const mj = a.id ? null : a.d.mj; // tu carro usa su propio manejo; los rivales, todos el mismo
  let fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), rx = -fz, rz = fx; // derecha
  let vf = a.vx * fx + a.vz * fz, vl = a.vx * rx + a.vz * rz; const suelo = K.suelo(a.x, a.z, a.y), tierra = a.y <= suelo + .03 && a.vy <= 1.5;
  const rampaOn = K.enRampa(a.x, a.z) && a.y > K.rampa(a.x) - 1;
  const dr = a.dk && vf > 7 && tierra;
  if (a.giro > 0) { a.giro -= dt; a.yaw += 11 * a.gd * dt * cl(a.giro * 1.6, .25, 1); vf *= Math.exp(-1.6 * dt); vl *= Math.exp(-1.2 * dt); }
  else {
    const vg = sm(0, 6, Math.abs(vf)) * (1 - .30 * sm(14, 27, vf)), gi = (mj ? (dr ? mj.gd : mj.gir) : dr ? 3.35 : 2.55) * vg * (tierra ? 1 : .35); a.w = damp(a.w || 0, -a.st * gi, dr ? (a.id ? 7 : 6) : (a.id ? 11 : 10.5), dt); a.yaw += a.w * dt;
    fx = Math.sin(a.yaw); fz = Math.cos(a.yaw); rx = -fz; rz = fx; vf = a.vx * fx + a.vz * fz; vl = a.vx * rx + a.vz * rz;
    if (tierra) {
      const fuera = a.lat > K.HALF + 1.4 && !rampaOn, tope = VMAX * (mj && a.tur > 1 ? a.tur * mj.tur : a.tur) * (fuera ? (mj ? mj.sal : .62) : 1) * (dr ? .97 : 1) * (mj ? mj.vel : a.d.hz * 1.12);
      if (a.br) vf -= 30 * dt * Math.sign(vf || 1); else if (a.thr && vf < tope) vf += (tope - vf) * (a.tur > 1 ? 2.6 : 1.55 * (mj ? mj.ace : 1)) * dt + 2.5 * dt; else vf -= (vf - Math.min(vf, tope)) * 1.6 * dt;
      const ag = mj ? (dr ? mj.ad : mj.ag) : dr ? 2.1 : 9.5, p = vl; vl *= Math.exp(-ag * dt); if (dr) vf += Math.abs(p - vl) * .80; // el derrape devuelve parte de la velocidad
      if (rampaOn && a.x < K.W.ramp[0]) { const c = angd(-Math.PI / 2 - a.yaw); a.yaw += c * 7 * dt; { const z = NV.salto.z; a.z = damp(a.z, z + cl(a.z - z, -.9, .9), 6, dt); }; vl *= Math.exp(-9 * dt); if (vf < 20.5) vf += 46 * dt; else vf = damp(vf, 20.5, 6, dt); if (!a.lz) { a.lz = 1; if (a === jug) lanzar(); } }
    }
  }
  if (a.lz === 1 && !rampaOn && a.y > 6) { a.lz = 2; vf = Math.max(vf, NV.salto.subeV); vl *= .2; a.vy = NV.salto.subeY; } // salida de la rampa: siempre alcanza a pasar el balde
  if (!rampaOn && tierra) a.lz = 0;
  a.vx = fx * vf + rx * vl; a.vz = fz * vf + rz * vl; a.vf = vf; a.vl = vl; a.drift = dr || (tierra && Math.abs(vl) > 3.4);
  const o = { x: a.x + a.vx * dt, z: a.z + a.vz * dt, y: a.y, vx: a.vx, vz: a.vz }; const h = K.chocar(o, .95); a.x = o.x; a.z = o.z; a.vx = o.vx; a.vz = o.vz; if (h > 3) golpeFijo(a, h);
  // altura
  const g2 = K.suelo(a.x, a.z, a.y);
  if (tierra && g2 >= a.y - .02 - Math.max(0, a.vy) * dt - .35 && !(a.salto && g2 < a.y - .3)) { const ny = damp(a.y, g2, 30, dt); a.vy = 0; a.y = rampaOn ? g2 : ny; if (a.aire > 0) a.aire = 0; }
  else { a.vy -= G * dt; a.y += a.vy * dt; a.aire += dt; if (a.y <= g2) { const im = -a.vy; a.y = g2; a.vy = 0; if (a.aire > .18) aterriza(a, im); a.aire = 0; } }
  const [i] = K.cerca(a.x, a.z, a.idx); const pt = K.PTS[i], t = K.TAN[i]; let di = i - a.idx; if (di > K.N / 2) di -= K.N; if (di < -K.N / 2) di += K.N; a.idx = i; a.prog += di; a.lado = (a.x - pt[0]) * -t[1] + (a.z - pt[1]) * t[0]; a.lat = Math.abs(a.lado); a.latd = a.lado;
  a.v = Math.hypot(a.vx, a.vz);
  if (est === 'carrera' && T > 1 && (a.v < 2.2 || a.lat > 9) && a.aire <= 0) { a.quieto = (a.quieto || 0) + dt; if (a.quieto > (a.id ? .9 : 1.4)) { a.quieto = 0; base(a, a.idx + 2, 0); a.vx = Math.sin(a.yaw) * 9; a.vz = Math.cos(a.yaw) * 9; a.escudo = 1.6; } } else a.quieto = 0;
  a.b.velocity.set(a.vx, a.vy, a.vz); a.b.position.set(a.x, a.y + .85, a.z); a.b.quaternion.setFromEuler(0, a.yaw, 0);
}
function golpeFijo(a, h) {
  if (a.escudo > 0) return; const now = T; if ((a.cd.f || 0) > now) return; a.cd.f = now + .25;
  if (a === jug) { chispas(a.x + Math.sin(a.yaw), a.y + .6, a.z + Math.cos(a.yaw), 14 + h | 0); S.fx.golpe(cl(h / 14, .25, 1)); sac = Math.max(sac, h * .05); hit = Math.max(hit, h * .05); vibra(30); GL.dispara(cl(h / 14, .4, .9), h > 9 ? 0 : 1.1); romperDerrape(); if (h > 6 && h <= a.d.mj.res) crujido(h, a.x, a.y + 1.2, a.z, cl(h / 12, .6, 1)); }
  if (h > (a.id ? 13.5 : a.d.mj.res)) explota(a);
}
function explota(a, k = 'explota') { // como en DRIFTWAY: se rompe en piezas y reaparece
  a.muerto = a === jug ? 1.05 : 1.5; a.g.visible = false; chispas(a.x, a.y + .8, a.z, 60, 1.5); fuego(a.x, a.y + .6, a.z, 12); polvo(a.x, a.y, a.z, 14, 2); piezas(a); if (a === jug) { S.sordina(.75); S.frena(.05); S.fx.golpe(1.4); sac = 1.1; hit = 1; vibra([60, 40, 90]); ono(k, a.x, a.y + 1.6, a.z, 1, .4); a.cargaT = Math.max(0, a.cargaT - .15); } else { const d = Math.hypot(a.x - jug.x, a.z - jug.z); if (est === 'carrera' && d < 24) { ono(k, a.x, a.y + 1.4, a.z, .55 * (1.2 - d / 24), .8); S.fx.golpe(.5); } }
}
const PZ = []; function piezas(a) { for (const c of a.ru) { const m = c.giro.children[0].clone(); m.scale.setScalar(1.18); E.add(m); PZ.push({ m, x: a.x, y: a.y + .6, z: a.z, vx: a.vx * .4 + rnd(-8, 8), vy: rnd(5, 13), vz: a.vz * .4 + rnd(-8, 8), rx: rnd(-14, 14), rz: rnd(-14, 14), t: 1.6 }); } for (let i = 0; i < 26; i++) part(a.x, a.y + .7, a.z, a.vx * .3 + rnd(-9, 9), rnd(3, 13), a.vz * .3 + rnd(-9, 9), rnd(.12, .3), rnd(.6, 1.3), ...(a.d.pz ? (i % 2 ? a.d.pz : [.6, .6, .6]) : a.d.neon.map((q) => q * .5)), .9, 26); }
function pasoPiezas(dt) { for (let i = PZ.length; i--;) { const p = PZ[i]; p.t -= dt; p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .35) { p.y = .35; p.vy *= -.5; p.vx *= .8; p.vz *= .8; } p.m.position.set(p.x, p.y, p.z); p.m.rotation.x += p.rx * dt; p.m.rotation.z += p.rz * dt; if (p.t < .3) p.m.scale.setScalar(1.18 * p.t / .3); if (p.t <= 0) { E.remove(p.m); PZ.splice(i, 1); } } }
function entreCarros() {
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = AU[i], b = AU[j]; if (a.muerto > 0 || b.muerto > 0 || Math.abs(a.y - b.y) > 1.6) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 3.4) continue;
    let toc = false; const la = a.d.la, lb = b.d.la; for (const p of [-la - a.d.co, la]) for (const q of [-lb - b.d.co, lb]) { const ex = b.x + Math.sin(b.yaw) * q - a.x - Math.sin(a.yaw) * p, ez = b.z + Math.cos(b.yaw) * q - a.z - Math.cos(a.yaw) * p, e = Math.hypot(ex, ez), m = 1.36; if (e < m && e > .001) {
      const nx = ex / e, nz = ez / e, c = (m - e) / 2; a.x -= nx * c; a.z -= nz * c; b.x += nx * c; b.z += nz * c; const rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rv > 0) { const im = rv * .78; a.vx -= nx * im * .7; a.vz -= nz * im * .7; b.vx += nx * im; b.vz += nz * im; if (i === 0) contacto(a, b, rv, nx, nz); toc = true; } } }
    if (i === 0 && est === 'carrera') { const k = 'n' + j, rel = Math.abs(a.v - b.v); if (toc) a.cd[k] = T + 1.2; else if (d < 2.5 && rel > 1.2 && (a.cd[k] || 0) < T) { a.cd[k] = T + 3; sumar(150, 'Pase cerca', 'k'); a.cargaT = Math.min(1, a.cargaT + .14); } }
  }
}
function contacto(a, b, rv, nx, nz) {
  if (rv < 2.2 || (a.cd['g' + b.id] || 0) > T) return; a.cd['g' + b.id] = T + .5; chispas((a.x + b.x) / 2, a.y + .7, (a.z + b.z) / 2, 10 + rv * 2 | 0); S.fx.golpe(cl(rv / 10, .3, 1)); sac = Math.max(sac, .2 + rv * .03); hit = Math.max(hit, .25); vibra(25); GL.dispara(cl(rv / 9, .4, .85), .9); if (est !== 'carrera') return; const sq = (rv > 5 || a.tur > 1.2) && a.tur > 1 && b.giro <= 0; if (sq || rv > 3.5) sq ? ono('saca', (a.x + b.x) / 2, a.y + 1.2, (a.z + b.z) / 2) : crujido(rv + 2, (a.x + b.x) / 2, a.y + 1.2, (a.z + b.z) / 2, .7);
  if ((rv > 5 || a.tur > 1.2) && a.tur > 1 && b.giro <= 0) { b.giro = .95; b.gd = Math.sign(nx * Math.cos(a.yaw) - nz * Math.sin(a.yaw)) || 1; b.vx += nx * 6; b.vz += nz * 6; b.vy = 5; b.y += .1; sumar(500, '¡Lo sacaste!', 'p'); a.cargaT = Math.min(1, a.cargaT + .3); lento(.32, .30); } else { sumar(100, 'Empujón'); a.cargaT = Math.min(1, a.cargaT + .08); }
}
function aterriza(a, im) { a.sqv -= im * .55; polvo(a.x, a.y, a.z, 8, 1.4); if (a === jug) { S.fx.caida(cl(im / 16, .3, 1.2)); sac = Math.max(sac, im * .035); vibra(45); if (im > 5) GL.dispara(cl(im / 18, .4, .95), .6); chispas(a.x, a.y + .1, a.z, 16, .8); if (im > 7 && est === 'carrera') ono('caida', a.x, a.y + .6, a.z, .9); if (a.saltoG) { a.saltoG = 0; S.golpe(a.lap); sumar(400, '¡Tremendo salto!', 'k'); a.cargaT = Math.min(1, a.cargaT + .35); } } }

/* ---------- Partida ---------- */
let primera = true, frN = 0, intT = 0, frSig = 0, fT1 = 0, fT2 = 0;
let est = 'carga', T = 0, tc = 0, puntos = 0, sac = 0, hit = 0, esT = 1, esMeta = 1, esFin = 0, choquitos = 0, tRomp = 0, derP = 0, derT = 0, derGr = 0, cine = null, mejorV = 0, tV = 0, ord = [], finT = 0, pausa = false, evt = 0;
const vibra = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
const lento = (k, seg) => { if (calmo) return; esMeta = k; esFin = seg; };
function aviso(t, c = '') { const d = document.createElement('div'); d.textContent = tr(t); if (c) d.className = c; const p = $('avisos'); while (p.children.length > 1) p.firstChild.remove(); p.append(d); setTimeout(() => d.remove(), 1150); }
function sumar(n, t, c) { const k = nivel(jug); n = Math.round(n * k); puntos += n; aviso(`${tr(t)} +${n}`, c); S.fx.punto(k * 2); }
const nivel = (a) => (a.tur > 1.45 ? 3 : a.tur > 1 ? 2 : 1);
function romperDerrape() { if (derP > 0) { derP = 0; derT = 0; $('combo').hidden = true; } }
function lanzar() { S.fx.lanza(); ono('lanza', jug.x, jug.y + 1.5, jug.z, 1, 2); sac = Math.max(sac, .35); }
function derrape(dt) {
  const a = jug, on = a.drift && a.v > 8 && !a.aire && !a.muerto && a.giro <= 0;
  if (on) { if (derT < .45 && derT + dt >= .45) ono('derrape', a.x, a.y + 1, a.z, .7, 4); derT += dt; derGr = .35; derP += dt * (40 + Math.abs(a.vl) * 26) * nivel(a) * (1 + Math.min(derT, 3) * .4); a.cargaT = Math.min(1, a.cargaT + dt * .24); } else if (derP > 0) { derGr -= dt; if (derGr <= 0) { const p = Math.round(derP / 10) * 10; if (p >= 80) { puntos += p; aviso(tr(p > 900 ? 'Derrape de locura' : p > 400 ? 'Tremendo derrape' : 'Buen derrape') + ' +' + p, p > 400 ? 'p' : ''); S.fx.punto(p > 400 ? 5 : 0); } derP = 0; derT = 0; $('combo').hidden = true; } }
  if (derP > 60) { $('combo').hidden = false; TB.cn(Math.round(derP / 10) * 10); }
}
function empezar() {
  S.iniciar(); S.musica(false); clearTimeout(fT1); clearTimeout(fT2); document.body.classList.remove('noche'); subtitulo('', 0, true); S.callar(); est = 'cuenta'; tc = primera ? -20 : 0; frN = 0; intT = 0; frSig = 0; if (!primera) S.preludio(2.55); T = 0; puntos = 0; derP = 0; cine = null; mejorV = 0; tV = 0; ord = []; evt = 0; esT = esMeta = 1; choquitos = 0; pausa = false; cuentaN = -1; bolera.t = 0; for (const k in onT) delete onT[k]; $('hud').classList.remove('q');
  $('tit').hidden = $('fin').hidden = $('pau').hidden = true; $('hud').hidden = false; rotulos(false); $('btb').hidden = $('bdr').hidden = !tactil; $('avisos').textContent = ''; $('combo').hidden = true; $('c').focus({ preventScroll: true }); document.body.classList.toggle('tac', tactil);
  parrilla(); SU.forEach(reponer);
}
function parrilla() { const o = [[1, 11, -1.5], [2, 8.5, 1.5], [3, 6, -1.5], [0, 3.5, 1.5]]; for (const [i, s, l] of o) { const a = AU[i]; base(a, s, l); a.prog = s; a.lap = 0; a.muerto = 0; a.escudo = 0; a.g.visible = true; a.tur = 1; a.cargaT = .4; a.fin = 0; a.st = 0; a.lz = 0; a.cd = {}; a.lane = l; a.laneT = l; } }
let cuentaN = -1, cuentaT = 9;
const CU = { cv: null, n: {}, h: 0 }; // la cuenta: el número del tablero que se prende, un brillo que lo cruza y corte seco a la carrera
function pintaCuenta(real) {
  const n = cuentaN, caja = $('cuenta'); if (n < 0 || cuentaT > 1.2) return; const H = Math.min(innerHeight * .38, innerWidth * .42), t = cuentaT; cuentaT += real; if (t > (n ? .86 : .8)) { cuentaT = 9; caja.textContent = ''; CU.cv = null; return; }
  if (CU.h !== H) { CU.h = H; CU.n = {}; } const a = CU.n[n] ||= new Numero(n ? String(n) : EN ? 'GO' : 'YA', H, !n); if (CU.cv !== a.cv) { caja.textContent = ''; caja.append(CU.cv = a.cv); }
  a.pinta(calmo ? 1 : cl(t / .16, 0, 1), calmo ? -1 : (t - .24) / .34); const e = calmo ? 1 : 1 + 1.1 * Math.max(0, 1 - t / .17) ** 3, f = cl((.85 - t) / .15, 0, 1); a.cv.style.transform = `scale(${(e * (calmo ? 1 : .86 + .14 * f)).toFixed(3)})`; a.cv.style.opacity = Math.min(1, t / .06, f).toFixed(2);
}
function reglas(dt) {
  const a = jug;
  if (est === 'cuenta') { tc += dt; if (tc < 0) { // primera carrera: la voz presenta y la canción arranca a tiempo para que el golpe caiga en el «¡Ya!»
      intT += dt; if (frN === 0) { tc = -20; if (S.listas() || intT > 1.2) { frN = 1; const e = S.largo('listo') + .3 + Math.max(1.6, S.largo('cinco')) + .15; S.preludio(Math.min(10.2, e + 2.55)); frSig = intT + Math.max(1.2, frase('listo')) + .3; tc = -e; } } else if (frN === 1 && intT > frSig) { frN = 2; const d = Math.max(1.6, frase('cinco')); tc = -d - .15; }
      if (frN && intT > .5 && (te.t || te.mt || toq.size)) { S.callar(); subtitulo('', 0, true); S.preludio(2.55); tc = 0; } else return; }
    const n = 3 - Math.floor(tc / .85); if (n !== cuentaN) { cuentaN = n; cuentaT = 0; S.fx.cuenta(n === 0); if (n < 2) ono(n ? 'listos' : 'ya'); if (n === 0) { est = 'carrera'; primera = false; S.musica(true); S.fx.arranca(); } } return; }
  if (est !== 'carrera') return; T += dt; tV += dt;
  for (const c of AU) { const l = Math.floor((c.prog - NV.meta) / K.N) + 1; if (l > c.lap) { c.lap = l; if (c === a && l > 1 && l <= VUELTAS) { mejorV = mejorV ? Math.min(mejorV, tV) : tV; aviso(l === VUELTAS ? 'Última vuelta' : tr('Vuelta') + ' ' + l, 'k'); if (l === VUELTAS) ono('ultima'); tV = 0; } else if (c === a && l === 1) tV = 0; if (l > VUELTAS && !c.fin) { c.fin = T; ord.push(c); if (c === a) { mejorV = Math.min(mejorV || 1e9, tV); terminar(); } } } }
  derrape(dt); tRomp -= dt; if (choquitos && tRomp <= 0) { const n = choquitos; choquitos = 0; if (n > 2) { sumar(n * 25, n > 7 ? '¡Demolición!' : 'Bloques al aire', n > 7 ? 'p' : ''); a.cargaT = Math.min(1, a.cargaT + n * .02); ono('bloques', a.x, a.y + 1.6, a.z, .8, 2); } } pasoBolera(dt);
  // salto
  if (a.aire > .05 && a.y > 7 && !a.saltoG) { a.saltoG = 1; S.vuelo(a.lap); S.fx.lento(); ono('salto', a.x, a.y + 1.5, a.z); if (!calmo) { cine = { t: 0, k: Math.max(0, a.lap - 1) % 3 }; lento(.30, 1.15); } }
  // los grupos de juguetes se vuelven a armar cuando el lote ya pasó
  for (const o of SU) if (o.tocado && !o.oculto && AU.every((c) => { const d = Math.abs(((o.s - c.idx + K.N * 1.5) % K.N) - K.N / 2); return d > 70; })) reponer(o);
  if (a.lap === VUELTAS && evt < 2 && a.prog > (VUELTAS - .42) * K.N) { evt = 2; frase('mama'); }
  if (evt === 0 && NV.sorpresa?.({ a, PE, aviso, ono, rnd })) evt = 1;
}
function terminar() {
  est = 'final'; finT = 0; S.fx.final(); lento(.35, .9); const p = ord.indexOf(jug) + 1; ono('meta'); if (p > 1) S.apaga(); if (p === 1) setTimeout(() => est === 'final' && ono('gana'), 1300); for (let i = 0; i < 90; i++) part(jug.x + rnd(-4, 4), rnd(3, 8), jug.z + rnd(-4, 4), rnd(-5, 5), rnd(1, 8), rnd(-5, 5), rnd(.10, .2), rnd(1.4, 3), ...[[.1, .25, 1.6], [1.6, .2, .6], [1.2, 1.1, 1]][i % 3], .5, 7, 0, .8);
  puntos += [2000, 1000, 500, 0][p - 1]; setTimeout(() => { if (est !== 'final') return; $('hud').hidden = $('btb').hidden = $('bdr').hidden = true; const rec = anota(nv, jug.fin), gana = p === 1, sube = gana && ganar(nv), sig = NIVELES[nv], pasa = gana && jugable(nv + 1); $('sg').hidden = !pasa; $('re').classList.toggle('g', pasa); selector(nv); $('fp').textContent = tr('Llegaste ' + ['de primero', 'de segundo', 'de tercero', 'de último'][p - 1]); $('ft').textContent = tr(gana ? '¡Ganaste!' : 'Perdiste'); $('fin').classList.toggle('g', gana); $('fq').textContent = sube ? EN ? `You unlocked ${sig.nombre.toLowerCase()}${sig.abre ? '' : ', which is on the way'}.` : `Abriste ${sig.nombre.toLowerCase()}${sig.abre ? '' : ', que viene en camino'}.` : gana ? FR.despierto : FR.otra;
    if (gana) fT1 = setTimeout(() => frase(sube ? 'sube' : 'despierto'), 400); else { const d = frase('perdiste'); fT1 = setTimeout(() => frase('otra'), d * 1000 + 450); fT2 = setTimeout(() => { $('fq').textContent = FR.dormir; frase('dormir'); }, 15000); }
    const f = $('fd'); f.textContent = '';
    const fila = (a, b, c) => { const d = document.createElement('div'), x = document.createElement('span'), y = document.createElement('div'), pu = a === 'Puntos', v = b.replace(/\D/g, ''); x.textContent = tr(a); y.className = 'n' + (c === 'yo l' ? ' l' : ''); y.setAttribute('role', 'img'); y.setAttribute('aria-label', b); (pu ? cifras(y, 6, 24, 30, 6.4) : cifras(y, 4, 24, 30, 6.4, { 0: ':', 2: '.' }))(v); if (c) d.className = c; d.append(x, y); f.append(d); };
    fila('Tiempo', tiempo(jug.fin), !rec || jug.fin < rec ? 'yo l' : 'yo'); fila('Mejor vuelta', tiempo(mejorV)); fila('Puntos', puntos.toLocaleString(EN ? 'en-US' : 'es-CO')); fila('Tu récord', tiempo(rec ? Math.min(rec, jug.fin) : jug.fin)); $('fin').hidden = false; $(pasa ? 'sg' : 're').focus({ preventScroll: true }); }, 2600);
}
const tiempo = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// en la portada el tablero está encendido: prueba todas las luces y queda en neutro, con el récord en el reloj
let noN = null, enc = 0; const rotulos = (i) => { $('ev').textContent = tr(i ? 'Vueltas' : 'Vuelta'); $('ec').textContent = tr(i ? 'Tu récord' : 'Tiempo'); $('ep').textContent = tr(i ? 'Rivales' : 'Posición'); document.body.classList.toggle('ini', i); pon('crono', 'l', i); };
function inicio() { enc = 0; rotulos(true); $('hud').hidden = false; $('dif').textContent = ''; $('hud').classList.remove('q'); }
// el logo son seis capas a distinta profundidad: se arman al encender y se mecen apenas con el mouse, el celular o solas
const LG = $('lg').firstElementChild, CP = [...LG.children], hondo = [0, 12, 20, 34, 50, 78, 79], quieto = matchMedia('(prefers-reduced-motion:reduce)').matches; let gx = 0, gy = 0, ix = 0, iy = 0, sen = null, anc = 0;
function capas(k) { k *= cl(LG.offsetWidth / 640, .4, 1.05); anc = LG.offsetWidth; CP.forEach((e, i) => { const z = hondo[i] * k; e.style.transform = `translateZ(${z.toFixed(1)}px) scale(${(1 - z / 900).toFixed(4)})`; }); } capas(1);
addEventListener('pointermove', (e) => { if (est === 'titulo' && e.pointerType === 'mouse') { gx = e.clientX / innerWidth * 2 - 1; gy = e.clientY / innerHeight * 2 - 1; } });
if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', (e) => { if (est !== 'titulo' || e.beta === null || e.gamma === null) return; const h = (screen.orientation?.angle || 0) * Math.PI / 180, x = e.gamma * Math.cos(h) + e.beta * Math.sin(h), y = e.beta * Math.cos(h) - e.gamma * Math.sin(h); if (!sen) sen = [x, y]; sen[0] += (x - sen[0]) * .01; sen[1] += (y - sen[1]) * .01; gx = cl((x - sen[0]) / 16, -1, 1); gy = cl((y - sen[1]) / 16, -1, 1); });
function mece(dt) {
  const s = quieto ? 0 : 1, a = 1 - sm(0, .9, enc); if (enc < 1.1 || LG.offsetWidth !== anc) capas(1 + (quieto ? 0 : a * 2.6)); ix = damp(ix, gx * s, 5, dt); iy = damp(iy, gy * s, 5, dt);
  LG.style.transform = `rotateX(${(5 - iy * 9 + s * 1.8 * Math.sin(enc * .9) + s * a * 14).toFixed(2)}deg) rotateY(${(-9 + ix * 13 + s * 4 * Math.sin(enc * .62) - s * a * 22).toFixed(2)}deg)`;
}
function tableroInicio(dt) {
  enc += dt; mece(dt); const k = enc < .75 ? sm(0, .75, enc) : 1 - sm(.95, 1.7, enc), pr = enc < 1.7; const r = record(nv);
  rv = damp(rv, pr ? k : .1 + .012 * Math.sin(enc * 9) + .01 * Math.sin(enc * 23), pr ? 22 : 9, dt); TB.rpm(rv); TB.tur(pr ? k : .4); BAR(((enc * 9) % 13) / 9);
  if ((tH -= dt) > 0) return; tH = .06; TB.vel(pr ? Math.round(k * 288) : 0); TB.mar(pr ? 8 : 'N'); TB.tup(pr ? Math.round(k * 100) : 40); for (const i of ['lt', 'ld', 'la']) pon(i, 'e', pr); pon('lu', 'e', false); pon('tur', 'l', false); pon('tup', 'l', false); pon('vuelta', 'l', false); pon('pos', 'l', false);
  TB.vuelta(pr ? 8 : VUELTAS); TB.pos(pr ? 8 : 3); TB.crono(pr ? '8888' : r ? tiempo(r).replace(/\D/g, '') : ' '); TB.pts(pr ? 888888 : 0); (nav || (nav = navegador($('mapa'), K.PTS)))(AU, jug);
}

/* ---------- Niveles en el tablero ---------- */
const NID = cifras($('nn'), 1, 96, 118, 26), SEL = NIVELES.map((d) => { const b = document.createElement('button'); b.type = 'button'; cifras(b, 1, 24, 30, 6.4)(d.n); b.onclick = () => elegir(d.n); $('nl').append(b); return b; });
function selector(n) { // rojo: el elegido; crema: abiertos; apagado: por abrir
  SEL.forEach((b, i) => { const d = NIVELES[i], ab = d.n <= abierto(), ju = jugable(d.n); b.className = d.n === n ? 'ac' : ju ? 'ab' : ''; if (d.n === nv) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.setAttribute('aria-label', `${tr('Nivel')} ${d.n}, ${d.nombre}${ju ? '' : tr(ab ? ', en camino' : ', cerrado')}`); });
  const d = NIVELES[n - 1]; $('ne').textContent = d.nombre; $('nx').textContent = jugable(n) ? '' : n <= abierto() ? tr('En camino') : EN ? `Win in ${NIVELES[n - 2].nombre.toLowerCase()} to unlock` : `Gana en ${NIVELES[n - 2].nombre.toLowerCase()} para abrir`; if (d.frase && jugable(n)) $('tp').textContent = d.frase;
}
let selT = 0; function elegir(n) { clearTimeout(selT); if (jugable(n)) { selector(n); if (n !== nv) irNivel(n, false); return; } selector(n); selT = setTimeout(() => selector(nv), 2400); } // uno cerrado se muestra un momento y vuelve

/* ---------- Taller: escoger el carrito ---------- */
// Todos los carritos están abiertos. Para que se ganen con los niveles basta con: const suyo = (i) => i < abierto();
const suyo = () => true;
const DAT = ['Velocidad', 'Aceleración', 'Derrape', 'Turbo'].map(tr).map((t) => { const d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('i'); a.className = 'et'; a.textContent = t; d.append(a, b); $('dat').append(d); return { d, h: huella(b, 10), v: 0, m: 0, t }; }), PUN = DEF.map(() => $('pun').appendChild(document.createElement('i')));
let TA = null, abriendo = false;
function ficha() { const k = TA.k, d = DEF[k], ab = suyo(k); $('tn').textContent = d.n; $('tf').textContent = ab ? d.fr : EN ? `Win in ${NIVELES[k - 1].nombre.toLowerCase()} to use it.` : `Gana en ${NIVELES[k - 1].nombre.toLowerCase()} para usarlo.`; DAT.forEach((q, i) => { q.m = d.ba[i]; q.d.setAttribute('aria-label', `${q.t}: ${d.ba[i]} ${EN ? 'out of' : 'de'} 10`); }); PUN.forEach((p, i) => { p.className = i === k ? 'ac' : ''; }); $('el').disabled = !ab; $('el').firstElementChild.textContent = tr(ab ? 'Elegir' : 'Cerrado'); }
async function abrirTaller() {
  if (abriendo || cambiando || est !== 'titulo') return; abriendo = true; const b = $('ta'), t = $('cq').textContent;
  try { if (!TA) TA = new Taller(R, L, GL, AU, DEF, { malla: () => glb('taller.glb'), tx, sombra: CAL.sombra / 2, calmo, S }); if (!TA.listo) { $('cq').textContent = tr('Abriendo…'); await TA.bajar(); } if (est !== 'titulo') return;
    est = 'taller'; TA.entrar(DEF.indexOf(jug.d)); DAT.forEach((q) => { q.v = 0; }); $('tit').hidden = true; $('hud').classList.add('q'); $('tal').hidden = false; L.u.uFade.value = 1; ficha(); S.fx.interruptor(); $('el').focus({ preventScroll: true });
  } catch (e) { console.error(e); aviso('No abrió el taller. Intenta otra vez', 'p'); } finally { $('cq').textContent = t; abriendo = false; }
}
function otro(l) { if (est !== 'taller') return; TA.pasar(TA.k + l, l); ficha(); }
function cerrarTaller(elige) { if (est !== 'taller') return; if (elige && suyo(TA.k)) ponCarro(TA.k); GL.t = 0; parrilla(); fc.yaw = jug.yaw; est = 'titulo'; $('tal').hidden = true; inicio(); $('tit').hidden = false; L.u.uFade.value = 1; $(elige ? 'go' : 'ta').focus({ preventScroll: true }); }
$('ta').onclick = abrirTaller; $('el').onclick = () => cerrarTaller(true); $('vo').onclick = () => cerrarTaller(false); $('ia').onclick = () => otro(-1); $('is').onclick = () => otro(1);
{ let x0 = 0, xa = 0, t0 = 0, id = null; // arrastrar gira el piso; un envión rápido cambia de carrito
  $('tal').addEventListener('pointerdown', (e) => { if (e.target.closest('button') || !TA) return; id = e.pointerId; x0 = xa = e.clientX; t0 = performance.now(); TA.agarrado = true; });
  addEventListener('pointermove', (e) => { if (est !== 'taller') return; if (e.pointerId === id) { TA.gira(e.clientX - xa); xa = e.clientX; } else if (e.pointerType === 'mouse') { TA.mx = e.clientX / innerWidth * 2 - 1; TA.my = e.clientY / innerHeight * 2 - 1; } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (e.pointerId !== id) return; id = null; if (!TA) return; TA.agarrado = false; TA.suelta(); const d = e.clientX - x0; if (k === 'pointerup' && performance.now() - t0 < 320 && Math.abs(d) > 46) otro(d < 0 ? 1 : -1); }); }
function pasoTaller(real) { TA.paso(real); GL.paso(real); for (const q of DAT) if (Math.abs(q.v - q.m) > .01) { q.v = calmo ? q.m : damp(q.v, q.m, 9, real); q.h(q.v / 10); } }

/* ---------- Controles: teclado, mouse, táctil y mando ---------- */
const DEDO = 84; // píxeles que recorre el dedo hasta girar del todo; si se pasa, el centro lo sigue y al devolverse responde de una
const te = {}, toq = new Map(); let guia = null, tX = 0, dir = 0, bT = false, bD = false, mX = 0, raton = false;
const MAPA = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'b', KeyS: 'b', ArrowUp: 'u', KeyW: 'u', Space: 't', ShiftLeft: 'd', ShiftRight: 'd', KeyX: 'x', ControlLeft: 'x' };
addEventListener('keydown', (e) => { if (est === 'taller') { if (e.code === 'ArrowLeft' || e.code === 'KeyA') otro(-1); else if (e.code === 'ArrowRight' || e.code === 'KeyD') otro(1); else if (e.code === 'Escape') cerrarTaller(false); return; } const k = MAPA[e.code]; if (k && est !== 'titulo' && $('fin').hidden) { te[k] = true; if (e.target.tagName !== 'BUTTON' || k !== 't') e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') pausar(); if (e.code === 'KeyM') mudo(); if (e.code === 'KeyR' && est === 'carrera' && !jug.muerto) { base(jug, jug.idx); jug.escudo = 1.5; } });
addEventListener('keyup', (e) => { const k = MAPA[e.code]; if (k) te[k] = false; }); addEventListener('blur', () => { for (const k in te) te[k] = false; toq.clear(); guia = null; bT = bD = false; });
const cv = $('c'); cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { if (e.button === 0) te.mt = true; else te.md = true; return; } toq.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (guia === null) { guia = e.pointerId; tX = 0; } });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { return; } if (e.pointerId !== guia) return; const o = toq.get(guia), d = e.clientX - o.x; if (Math.abs(d) > DEDO) o.x = e.clientX - Math.sign(d) * DEDO; tX = cl(d / DEDO, -1, 1); });
const suelt = (e) => { if (e.pointerType === 'mouse') { te.mt = te.md = false; return; } toq.delete(e.pointerId); if (e.pointerId === guia) { guia = null; tX = 0; } }; addEventListener('pointerup', suelt); addEventListener('pointercancel', suelt); addEventListener('contextmenu', (e) => e.preventDefault());
for (const [id, f] of [['btb', (v) => bT = v], ['bdr', (v) => bD = v]]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); f(true); b.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { f(false); b.classList.remove('on'); }); }
let sil = false; function mudo() { sil = !sil; S.silencio(sil); $('bm').classList.toggle('no', sil); $('bm').setAttribute('aria-label', tr(sil ? 'Activar sonido' : 'Silenciar')); }
// «Ir a dormir»: se apaga la luz del cuarto y queda la frase; cualquier toque vuelve a la portada
let noT = 0; function dormir() { clearTimeout(fT1); clearTimeout(fT2); $('fin').hidden = true; document.body.classList.add('noche'); S.musica(false); S.callar(); S.fx.interruptor(); S.motor(0, 0, 0, false); $('noc').hidden = false; { const h = new Date(); (noN || (noN = cifras($('noh'), 4, 66, 84, 18, { 1: ':' })))(String(h.getHours()).padStart(2, '0') + String(h.getMinutes()).padStart(2, '0')); } noT = performance.now(); fT1 = setTimeout(() => frase('noches'), 900); }
function despertar() { if (performance.now() - noT < 700) return; clearTimeout(fT1); S.fx.interruptor(); document.body.classList.remove('noche'); $('noc').hidden = true; parrilla(); est = 'titulo'; inicio(); $('tit').hidden = false; $('go').focus({ preventScroll: true }); }
function pausar(v) { if (est !== 'carrera' && est !== 'cuenta') return; pausa = v ?? !pausa; $('pau').hidden = !pausa; $('hud').classList.toggle('q', pausa); if (tactil) $('btb').hidden = $('bdr').hidden = pausa; S.musica(!pausa && (est === 'carrera' || tc >= 0 || frN > 0), true); if (pausa) S.callar(); S.motor(0, 0, 0, false); if (pausa) $('se').focus({ preventScroll: true }); else cv.focus({ preventScroll: true }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
$('go').onclick = $('re').onclick = $('ri').onclick = () => { if (!cambiando) empezar(); }; $('sg').onclick = () => irNivel(nv + 1, true); $('do').onclick = dormir; $('noc').onclick = despertar; $('se').onclick = () => pausar(false); $('bp').onclick = () => pausar(); $('bm').onclick = mudo; { const b = $('bi'); b.textContent = EN ? 'ES' : 'EN'; b.lang = EN ? 'es' : 'en'; b.setAttribute('aria-label', EN ? 'Leer en español' : 'Read in English'); b.onclick = cambiar; }
let auto = Q.has('auto');
function entrada(dt) {
  const a = jug; let x = (te.r ? 1 : 0) - (te.l ? 1 : 0), t = te.t || te.mt || bT || toq.size >= 2, d = te.d || te.md || bD, f = te.b, x3 = te.x || toq.size >= 3;
  if (!x && guia !== null) x = Math.sign(tX) * Math.abs(tX) ** 1.55;
  const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (gp) { const s = gp.axes[0] || 0, b = (i) => gp.buttons[i] && gp.buttons[i].pressed; if (Math.abs(s) > .12) x = s; t = t || b(0) || b(7); d = d || b(1) || b(5); f = f || b(6); x3 = x3 || b(4); }
  if (est === 'final' || auto) { piloto(a, dt); a.tur = 1; if (auto) { const g = a.cargaT > .5 && curvaMax(a.idx, 26) < .035; a.tur = g || (a.tb && a.cargaT > .05 && curvaMax(a.idx, 18) < .04) ? 1.42 : 1; a.tb = a.tur > 1; } }
  else { a.st = damp(a.st, x, 9, dt); a.br = f ? 1 : 0; a.dk = d || (Math.abs(a.st) > .92 && a.v > 15 && Math.abs(x) > .95 && tactil && (a.stT = (a.stT || 0) + dt) > .4); if (Math.abs(x) < .8) a.stT = 0; a.thr = 1; const q = a.cargaT > (a.tb ? 0 : .06); a.tb = t && q && !a.muerto; if (a.tb && !a.tb0) { S.fx.turbo(); GL.dispara(.45, 2.2); ono('turbo', jug.x, jug.y + 1.3, jug.z, .85, 3.5); sac = Math.max(sac, .18); } a.tur = a.tb ? (x3 ? 1.62 : 1.42) : 1; }
  a.tb0 = a.tb; if (a.tur > 1) a.cargaT = Math.max(0, a.cargaT - dt * (a.tur > 1.5 ? .46 : .27) * a.d.mj.gas); else a.cargaT = Math.min(1, a.cargaT + dt * .02);
}

/* ---------- Dibujo de carros y cámara ---------- */
const cp = new V3(-20, 3, 44), ct = new V3(), fc = { yaw: 0, fov: 62 };
function pintar(a, dt) {
  if (!a.g.visible) return; const f = [Math.sin(a.yaw), Math.cos(a.yaw)], tie = a.aire <= 0; const g1 = tie ? K.suelo(a.x + f[0], a.z + f[1], a.y + .4) : 0, g0 = tie ? K.suelo(a.x - f[0], a.z - f[1], a.y + .4) : 0; const pt = tie ? Math.atan2(cl(g1 - g0, -1.9, 1.9), 2) : cl(Math.atan2(a.vy, 20) * .9, -.6, .6);
  a.pit = damp(a.pit, pt, tie ? 16 : 5, dt); const la = (a.w || 0) * a.v; a.roll = damp(a.roll, cl(la * (a.id ? .0052 : .0036), a.id ? -.2 : -.13, a.id ? .2 : .13) + (a.aire > .1 ? -a.st * .5 : 0), 8, dt);
  a.sqv += (-a.sq * 260 - a.sqv * 13) * dt; a.sq = cl(a.sq + a.sqv * dt, -.28, .22); { // la trompa y el labio no atraviesan el piso al caer de nariz
    const s = Math.sin(tie ? a.pit - pt : a.pit), alto = tie ? 0 : Math.max(0, a.y - K.suelo(a.x, a.z, a.y)); a.g.position.set(a.x, a.y + Math.max(0, Math.max(-s * 1.75 - .15, -s * 1.02, s * 1.02) - alto), a.z); }
  a.g.rotation.set(-a.pit, a.yaw, 0, 'YXZ'); a.cu.rotation.set(cl((a.vf0 - a.vf || 0) * .25, -.06, .07), 0, a.roll); a.vf0 = a.vf; const sq = a.sq * .5 + Math.sin(T * 47 + a.id) * .004 * a.v / 18; a.cu.scale.set(1 - sq * .35, 1 + sq, 1 - sq * .2);
  a.rg = (a.rg || 0) + a.vf * dt / (a.d.r * 1.18); for (const r of a.ru) { r.giro.rotation.x = r.s < 0 ? a.rg : a.rg; if (r.d) r.p.rotation.y = -a.st * .42 * (a.drift ? -.6 : 1); }
  if (a.escudo > 0) a.cu.visible = Math.floor(a.escudo * 12) % 2 === 0; else a.cu.visible = true; for (const r of a.ru) r.p.visible = a.cu.visible; // en el reingreso parpadea el carro entero
  const y = a.y + .035, n = a.d.neon, h = cl(1 - (a.y - K.suelo(a.x, a.z, 0)) / 3, 0, 1), ty = a.tur > 1 ? 1.5 : 1;
  if (tie || h > 0) luzq(_a.set(a.x, (tie ? a.y : K.suelo(a.x, a.z, 0)) + .27, a.z), 0, 3.6, 5.2, a.yaw, n[0] * .42 * ty * h, n[1] * .42 * ty * h, n[2] * .42 * ty * h, true);
  const cx = Math.cos(a.yaw), sz = -Math.sin(a.yaw), at = a.d.at; for (const s of [-1, 1]) { const o = s * .43; luzq(_a.set(a.x + f[0] * 1.42 + cx * o, a.y + .72, a.z + f[1] * 1.42 + sz * o), 0, .85, .85, 0, .8, .68, .48); luzq(_a.set(a.x - f[0] * at + cx * o, a.y + a.d.ay, a.z - f[1] * at + sz * o), 0, a.br ? 1.1 : .62, a.br ? .9 : .46, 0, a.br ? 2.4 : .7, .02, .02); }
  if (a.id) luzq(_a.set(a.x + f[0] * 4.6, y + .23, a.z + f[1] * 4.6), 0, 3.4, 7, a.yaw, .16, .14, .10, true);
  if (a.tur > 1) for (const s of [-.3, .3]) for (let i = 0; i < 4; i++) { const q = i / 4 * dt; part(a.x - f[0] * (at - .05) + cx * s - a.vx * q, a.y + a.d.ey, a.z - f[1] * (at - .05) + sz * s - a.vz * q, a.vx * .8 + rnd(-.3, .3), rnd(-.1, .3), a.vz * .8 + rnd(-.3, .3), rnd(.10, .24), rnd(.05, .16), ...(a.tur > 1.5 ? [2.6, .4, 1.2] : [.4, .9, 3.2]), 0, .001, -.5); }
  const dz = a.drift && tie && a.v > 7; for (const [k, s] of [[0, -1], [1, 1]]) { const wx = a.x + f[0] * a.d.ax[0] * 1.18 + cx * s * a.d.tr * 1.18, wz = a.z + f[1] * a.d.ax[0] * 1.18 + sz * s * a.d.tr * 1.18; marca(a, k, wx, wz, dz && a.y < .5 ? .62 : 0);
    if (dz && Math.random() < dt * 46) { const q = .055 + Math.random() * .03; part(wx, a.y + .15, wz, a.vx * .25 + rnd(-1, 1), rnd(.4, 1.5), a.vz * .25 + rnd(-1, 1), rnd(.5, .9), rnd(.5, 1.05), (q + n[0] * .07) * .62, (q + n[1] * .07) * .62, (q + n[2] * .07) * .62, .13, -.8, 2.4, 1.6); } }
}
let tDer = 0; // derrape sostenido: el camión empieza a romperse cuando las llantas ya van raspando
function friccion(dt) { const a = jug; tDer = est === 'carrera' && a.drift && a.aire <= 0 && a.v > 9 && Math.abs(a.vl) > 2.2 ? tDer + dt : 0; if (tDer > .22 && GL.dispara(cl(Math.abs(a.vl) / 13, .35, .65), 1.5)) tDer = 0; }
function camara(dt, real) {
  const a = jug, f = L.u; let foc = 5, ap = .30, fov = 62;
  if (est === 'titulo' || est === 'carga') { const t = performance.now() / 1000, y = a.yaw + Math.PI * .80 - .04 + Math.sin(t * .13) * .24; const r = innerWidth < innerHeight ? 7.4 : 5.6; cp.set(a.x - Math.sin(y) * r, 1.25 + Math.sin(t * .2) * .3, a.z - Math.cos(y) * r); const lat = innerWidth < innerHeight ? 0 : -1.55; ct.set(a.x + Math.cos(y) * lat * -1, innerWidth < innerHeight ? .1 : .72, a.z + Math.sin(y) * lat); cam.position.copy(cp); cam.lookAt(ct); fov = 44; foc = r - .85; ap = .9; }
  else if (est === 'cuenta') { const t = tc < 0 ? Math.min(0, intT * .2 - 1.2) : tc / .85, s = [Math.sin(a.yaw), Math.cos(a.yaw)]; if (t < 1) { cp.set(a.x + s[0] * (4.6 - t) + 1.2, .75, a.z + s[1] * 3 + 2.4 - t * .7); ct.set(a.x, .95, a.z); fov = 40; } else if (t < 2) { const u = t - 1; cp.set(a.x + 1 - u * 2.2, .55, a.z - 3.1); ct.set(a.x + 1.4, .7, a.z); fov = 46; } else { const u = sm(2, 3.1, t); cp.set(a.x - s[0] * mix(9, 4.9, u), mix(4.4, 2.35, u), a.z - s[1] * mix(9, 4.9, u)); ct.set(a.x + s[0] * 5, .9, a.z + s[1] * 5); fov = mix(50, 62, u); } fc.yaw = a.yaw; cam.position.copy(cp); cam.lookAt(ct); foc = cp.distanceTo(_a.set(a.x, 1, a.z)); ap = .9; }
  else if (cine && est === 'carrera') { cine.t += real; const t = cine.t; ct.set(a.x, a.y + .9, a.z); if (cine.k === 1) cp.set(a.x - 6.5 + t * 1.6, a.y + .5 - t * .5, a.z + 2.6 - t * 1.2); else { const q = NV.salto.tomas[cine.k ? 1 : 0]; cp.set(q[0] + q[3] * t, q[1] + q[4] * t, q[2] + q[5] * t); } cam.position.copy(cp); cam.lookAt(ct); fov = [20, 34, 25][cine.k] + t * [22, 16, 12][cine.k]; foc = cp.distanceTo(ct); ap = .8; f.uBar.value = damp(f.uBar.value, .09, 14, real); if (t > 1.5 || (t > .2 && a.aire <= 0)) { cine = null; fc.yaw = a.yaw; esFin = 0; } }
  else {
    const va = a.v > 3 ? Math.atan2(a.vx, a.vz) : a.yaw, ob = a.muerto > 0 ? fc.yaw : a.yaw + angd(va - a.yaw) * .55; fc.yaw += angd(ob - fc.yaw) * (1 - Math.exp(-(a.drift ? 4.2 : 6.5) * dt)); const s = Math.sin(fc.yaw), c = Math.cos(fc.yaw), ret = innerWidth < innerHeight ? 1.32 : 1, ds = (5.5 + a.d.dc + a.v * .045 + .5 * (fc.tu = damp(fc.tu || 0, a.tur > 1 ? 1 : 0, 5, dt))) * ret, al = (2.75 + a.v * .012) * (ret > 1 ? 1.25 : 1);
    if (est === 'final') { finT += real; const y = fc.yaw + finT * .55; cp.set(a.x + Math.sin(y) * 5.4, a.y + 1.5, a.z + Math.cos(y) * 5.4); ct.set(a.x, a.y + .9, a.z); } else { cp.set(a.x - s * ds, damp(cp.y, a.y + al, 9, dt), a.z - c * ds); ct.set(a.x + s * 4.5, a.y + 1.0 - .8 * (fc.ai = damp(fc.ai || 0, a.aire > .12 ? 1 : 0, 5, dt)), a.z + c * 4.5); }
    cp.y = Math.min(cp.y, NV.techo(a.x, a.z)); if (est !== 'final' || 1) { const q = K.centro(cp.x, cp.z, a.idx), cd_ = Math.hypot(cp.x - q[0], cp.z - q[1]), m = 3.9; if (cd_ > m) { const u = m / cd_; cp.x = q[0] + (cp.x - q[0]) * u; cp.z = q[1] + (cp.z - q[1]) * u; } } { const q = NV.camara; cp.x = cl(cp.x, q[0], q[1]); cp.z = cl(cp.z, q[2], q[3]); } cam.position.copy(cp); cam.lookAt(ct); cam.rotateZ((a.w || 0) * -.030 * cl(a.v / 18, 0, 1)); fov = (a.tur > 1.5 ? 88 : a.tur > 1 ? 79 : 60 + a.v * .32); foc = est === 'final' ? cp.distanceTo(ct) : ds; f.uBar.value = damp(f.uBar.value, 0, 10, real);
  }
  if (sac > .002) { const k = calmo ? .2 : 1; cam.position.x += rnd(-1, 1) * sac * .16 * k; cam.position.y += rnd(-1, 1) * sac * .16 * k; cam.rotateZ(rnd(-1, 1) * sac * .03 * k); sac *= Math.exp(-7 * real); } hit *= Math.exp(-5 * real);
  fc.fov = est === 'cuenta' || est === 'titulo' || cine ? fov : damp(fc.fov, fov, 5, real); cam.fov = innerWidth < innerHeight ? fc.fov * 1.12 : fc.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  f.uV.value = damp(f.uV.value, est === 'carrera' && !cine && !calmo ? sm(9, 26, a.v) * (a.tur > 1 ? 1.5 : .85) : 0, 6, real); f.uHit.value = hit; f.foc.value = foc; f.ap.value = ap; _a.set(a.x, a.y + .8, a.z).project(cam); f.uB.value.set(_a.x * .5 + .5, _a.y * .5 + .5);
}
function luces() {
  const a = jug, s = Math.sin(a.yaw), c = Math.cos(a.yaw), v = a.g.visible ? 1 : 0; A.faro.position.set(a.x + s * 1.0, a.y + 1.0, a.z + c * 1.0); A.faro.target.position.set(a.x + s * 11, a.y - .3 + Math.tan(a.pit) * 9, a.z + c * 11); A.faro.intensity = 150 * v; A.freno.position.set(a.x - s * 2, a.y + .7, a.z - c * 2); A.freno.intensity = v * (a.br ? 9 : 1.3);
  A.neon.position.set(a.x, a.y + .35, a.z); A.neon.intensity = v * (a.tur > 1 ? 16 : 5); a.tur > 1.5 ? A.neon.color.set(0xff2a74) : A.neon.color.setRGB(...a.d.neon).multiplyScalar(.62); if (A.ambar) A.ambar.emissiveIntensity = est === 'carrera' ? (Math.sin(performance.now() / 85) > 0 ? 7 : .8) : 1.2;
  // luz de set: solo para la toma del salto (y un poco en la portada); en carrera está apagada
  const k = cine && est === 'carrera' ? 1 : est === 'titulo' || est === 'carga' ? .3 : 0; A.set1.intensity = damp(A.set1.intensity, 50 * k * v, 20, 1 / 60); A.set2.intensity = damp(A.set2.intensity, 62 * k * v, 20, 1 / 60);
  if (k) { _a.set(cam.position.x - a.x, 0, cam.position.z - a.z).normalize(); A.set1.position.set(a.x + _a.x * 4 - _a.z * 2.4, a.y + 3.4, a.z + _a.z * 4 + _a.x * 2.4); A.set2.position.set(a.x - _a.x * 3 + _a.z * 3, a.y + 2.6, a.z - _a.z * 3 - _a.x * 3); }
  if (A.enCine !== !!cine) { A.enCine = !!cine; document.body.classList.toggle('cine', A.enCine); }
  if (a.d.stop) for (const o of a.d.stop) o.scale.setScalar(a.br ? 1.35 : 1);
  const q = A.sol; q.target.position.set(a.x + Math.sin(fc.yaw) * 7, 0, a.z + Math.cos(fc.yaw) * 7); q.position.copy(q.target.position).addScaledVector(SOL, -45);
  if (A.tap?.pelo) { const p = A.tap.pelo; p.position.set(cam.position.x + Math.sin(fc.yaw) * 9, 0, cam.position.z + Math.cos(fc.yaw) * 9); p.visible = p.position.x > K.RUG[0] - 18 && p.position.x < K.RUG[2] + 18 && p.position.z > K.RUG[1] - 18 && p.position.z < K.RUG[3] + 18; }
}
let posA = 4, tH = 0, rv = 0, nav = null; const TB = { vel: cifras($('vel'), 3, 96, 76, 21), pos: cifras($('pos'), 1, 62, 72, 17), vuelta: cifras($('vuelta'), 1, 40, 46, 11), crono: cifras($('crono'), 4, 30, 40, 8.5, { 0: ':', 2: '.' }), pts: cifras($('pts'), 6, 22, 30, 6), mar: cifras($('mar'), 1, 34, 44, 10), tup: cifras($('tup'), 3, 22, 30, 6), cn: cifras($('cn'), 4, 66, 72, 17), rpm: barras($('rpm'), 38, 300, 40), tur: huella($('tur'), 14) };
const pon = (id, k, v) => { const c = $(id).classList; if (c.contains(k) !== !!v) c.toggle(k, !!v); };
function hud(dt) {
  if ($('hud').hidden || !jug) return; if (est === 'titulo') { tableroInicio(dt); return; } if (est === 'carga') return; tH -= dt; const a = jug, lle = a.cargaT > .95;
  if (tactil) { const b = $('btb'); b.style.setProperty('--c', a.cargaT.toFixed(3)); b.classList.toggle('ll', lle); const g = guia !== null && toq.get(guia), v = $('vol'); v.hidden = !g || est !== 'carrera'; if (g) { v.style.transform = `translate(${g.x}px,${g.y}px)`; v.firstElementChild.style.transform = `translateX(${tX * 52}px) skewX(-12deg)`; } }
  const v = a.v * (.55 + .45 * esT), gi = est === 'carrera' ? cl((.9 + S.giro(v) * 5.6 + (a.tur > 1 ? 1.1 : 0) + (a.aire > .1 ? .8 : 0)) / 9, 0, 1) : tc > 0 ? .28 + .2 * Math.abs(Math.sin(tc * 5)) : .1; rv = damp(rv, gi, 14, dt); TB.rpm(rv); TB.tur(a.cargaT);
  if (tH > 0) return; tH = .08; const ult = a.lap >= VUELTAS && est === 'carrera'; TB.vel(Math.round(a.v * 9.4)); TB.mar(est !== 'carrera' ? 'N' : v < 7 ? 1 : v < 13 ? 2 : 3); TB.tup(Math.round(a.cargaT * 100)); pon('lt', 'e', a.tur > 1); pon('ld', 'e', a.drift); pon('la', 'e', a.aire > .1); pon('lu', 'e', ult); pon('tur', 'l', lle); pon('tup', 'l', lle); pon('vuelta', 'l', ult);
  const o = [...AU].sort((x, y) => (y.fin ? 1e6 - y.fin : y.prog) - (x.fin ? 1e6 - x.fin : x.prog)), p = o.indexOf(a) + 1; if (p !== posA) { if (est === 'carrera' && T > 4 && p < posA && (a.cd.pos || 0) < T) { a.cd.pos = T + 5; aviso(p === 1 ? '¡Vas de primero!' : EN ? 'Up to ' + (p === 2 ? '2nd' : '3rd') : 'Pasaste a ' + p + '.º', 'k'); } posA = p; const e = $('pos'); e.classList.remove('pop'); void e.offsetWidth; if (T > 1) e.classList.add('pop'); } $('hud').querySelectorAll('.lp i').forEach((e, i) => { const l = cl(a.lap, 1, VUELTAS) - 1; e.className = i < l ? 'ya' : i === l ? 'ac' : ''; });
  TB.pos(p); pon('pos', 'l', p === 1); TB.vuelta(cl(a.lap, 1, VUELTAS)); TB.crono(tiempo(T).replace(/\D/g, '')); TB.pts(Math.round(puntos));
  const r = o[p === 1 ? 1 : p - 2], d = (r.prog - a.prog) / Math.max(8, a.v); $('dif').textContent = T > 3 && est === 'carrera' ? `${r.d.n} ${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)} s` : '';
  (nav || (nav = navegador($('mapa'), K.PTS)))(AU, a);
}

/* ---------- Bucle ---------- */
let ult = 0, acum = 0, dpr = CAL.dpr, lentos = 0, cuadros = 0;
function medida() { const w = innerWidth, h = innerHeight; R.setPixelRatio(1); const W_ = Math.round(w * dpr), H_ = Math.round(h * dpr); R.setSize(W_, H_, false); L.size(W_, H_); cam.aspect = w / h; if (P.m) P.m.uniforms.h.value = H_ * .9; }
addEventListener('resize', medida);
addEventListener('pointerdown', (e) => { if (e.target.closest?.('section button,.bot button')) S.fx.clic(); }, true);
function simular(real) {
  for (const a of AU) fijo(a);
  if (esFin > 0) { esFin -= real; if (esFin <= 0) esMeta = 1; } else esMeta = 1; esT = damp(esT, esMeta, esMeta < esT ? 18 : 7, real); const dt = real * esT;
  reglas(dt); if (est === 'carrera' || est === 'final') { entrada(dt); for (const a of AU) if (a.id) piloto(a, dt); acum = Math.min(acum + dt, .1); const h = 1 / 120; while (acum >= h) { for (const a of AU) { a.pr = [a.x, a.y, a.z, a.yaw]; fisica(a, h); } entreCarros(); acum -= h; } despierta(); FW.step(1 / 60, dt, 3); for (const a of AU) entre(a); }
  return dt;
}
// La física va a paso fijo y la pantalla no: se dibuja el punto intermedio, para que ni el carro ni la cámara den tirones.
function fijo(a) { if (a.si) { [a.x, a.y, a.z, a.yaw] = a.si; a.si = null; } }
function entre(a) { const q = a.pr; if (!q || a.si) return; const s = [a.x, a.y, a.z, a.yaw], u = acum * 120; if (Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]) > 1) return; a.si = s; a.x = mix(q[0], s[0], u); a.y = mix(q[1], s[1], u); a.z = mix(q[2], s[2], u); a.yaw = q[3] + angd(s[3] - q[3]) * u; }
export function cuadro(real) {
  uni.uT.value += real; if (est === 'taller') { pasoTaller(real); L.u.uFade.value = damp(L.u.uFade.value, 0, 3.2, real); return; } const dt = pausa ? 0 : simular(real); if (!pausa) { F.k = 0; for (const a of AU) pintar(a, Math.max(dt, 1e-4)); pasoTren(dt); pasoPart(dt); pasoPiezas(dt); pasoSueltos(dt); GL.paso(dt); friccion(dt); camara(dt, real); luces(); for (let i = F.k; i < F.n; i++) F.m.setMatrixAt(i, _m.makeScale(0, 0, 0)); F.m.instanceMatrix.needsUpdate = true; F.m.instanceColor.needsUpdate = true; hud(real); pintaCuenta(real); pasoOnos(real * mix(esT, 1, .6)); S.motor(jug.v * (.55 + .45 * esT), jug.tur > 1, jug.aire > .1, est === 'carrera' || est === 'cuenta', jug.drift && est === 'carrera'); S.compas(cl((jug.lap || 1) / 3 + (jug.tur > 1 ? .4 : 0), 0, 1)); }
  L.u.uFade.value = damp(L.u.uFade.value, 0, 2.2, real);
}
const dibuja = () => (est === 'taller' ? L.render(TA.esc, TA.cam) : L.render(E, cam));
function bucle(t) { requestAnimationFrame(bucle); if (document.hidden) { ult = t; return; } const r = Math.min((t - ult) / 1000, .05), crudo = t - ult; ult = t; cuadro(r); dibuja();
  // si el equipo no alcanza, baja la resolución antes que la fluidez
  if (++cuadros > 40) { lentos = mix(lentos, crudo > 23 ? 1 : 0, .04); if (lentos > .55 && dpr > .62) { dpr = Math.max(.6, dpr * .84); lentos = 0; medida(); if (dpr < .85 && A.tap?.pelo) { A.tap.pelo.count = Math.min(A.tap.pelo.count, 3); } } } }
(async () => {
  $('ayuda').innerHTML = (tactil ? [['Arrastra', 'girar'], ['Dos dedos', 'turbo'], ['Botones', 'turbo y derrape']] : [['← →', 'girar'], ['Espacio', 'turbo'], ['Shift', 'derrape'], ['↓', 'freno'], ['M', 'sonido']]).map(([a, b]) => `<div><dt>${tr(a)}</dt><dd>${tr(b)}</dd></div>`).join('');
  if (TEST && Q.has('doble')) NIVELES[1].abre = NIVELES[0].abre; // prueba: el nivel 2 usa el cuarto
  try { await cargar(); } catch (e) { console.error(e); $('go').firstElementChild.textContent = tr('No cargó. Recarga la página'); throw e; }
  parrilla(); est = 'titulo'; medida(); fc.yaw = jug.yaw; selector(nv); $('go').disabled = false; $('go').firstElementChild.textContent = tr('Correr'); inicio(); $('go').focus({ preventScroll: true });
  if (TEST) { Object.assign(window, { J: { crujido, crU: () => ultC, get nv() { return nv; }, get cambiando() { return cambiando; }, irNivel, selector, Z, get est() { return est; }, get T() { return T; }, get puntos() { return puntos; }, get ord() { return ord.map((o) => o.d.n); }, AU, SU, FW, S, frase, subtitulo, ono, ON, GL, explota, suelta, base, luces, entrada, K, L, R, E, cam, A, P, te, empezar, cuadro, dib: dibuja, DEF, ponCarro, parrilla, otro, get TA() { return TA; }, auto: (v) => { auto = v; }, S } }); document.title = 'listo'; }
  else { ult = performance.now(); requestAnimationFrame(bucle); }
})();
