// El taller: un cuarto de fichas, palitos y botones donde se escoge el carrito. Escena aparte; se baja la primera vez que se entra.
import * as THREE from 'three';
import { horneado } from './luz.js';

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ESCALA = { muros: 0, cosas: 0 }, ALTO = .425; // brillo máximo de cada atlas (lo da taller.py) y altura del piso giratorio
export class Taller {
  constructor(R, L, GL, AU, DEF, { malla, tx, sombra, calmo, S }) { Object.assign(this, { R, L, GL, AU, DEF, malla, tx, sombra, calmo, S }); this.cam = new THREE.PerspectiveCamera(36, 1, .1, 60); this.esc = new THREE.Scene(); this.centro = new THREE.Vector3(0, 1.3, 0); this.k = 0; this.t = 0; this.w = .3; this.cae = 9; this.mx = this.my = this.px = this.py = 0; }
  async bajar() {
    if (this.listo) return; const [g, muros, cosas, disco, esc] = await Promise.all([this.malla(), this.tx('taller_muros.jpg', false), this.tx('taller_cosas.jpg', false), this.tx('plato.jpg'), fetch('a/taller.json').then((r) => r.json())]); Object.assign(ESCALA, esc);
    const E = this.esc, T = { muros, cosas }, P = this.plato = new THREE.Group(); this.luces = []; E.add(P); g.scene.updateMatrixWorld(true); const m = []; g.scene.traverse((o) => o.isMesh && m.push(o));
    for (const o of m) {
      let n = o.name; for (let p = o; p; p = p.parent) if (p.name in ESCALA || p.name === 'luces' || p.name === 'plato') { n = p.name; break; }
      if (T[n]) { const t = T[n]; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; o.material = horneado(t, ESCALA[n] * .74, n === 'muros' ? .34 : .5, n === 'muros' ? .55 : .35); }
      else if (n === 'luces') { const c = o.material.color.clone(), q = o.material.name; o.material = new THREE.MeshBasicMaterial({ color: c.multiplyScalar(q.includes('ffd9a0') ? 1.1 : q.includes('ffc27a') ? 1.7 : 3) }); if (q.includes('18b8ff')) this.luces.push([o.material, o.material.color.clone()]); }
      else { const l = o.material.name === 'perla'; o.material = new THREE.MeshPhysicalMaterial({ color: o.material.color, roughness: .3, clearcoat: 1, clearcoatRoughness: .12, emissive: l ? 0xffa040 : 0, emissiveIntensity: l ? 1.4 : 0 }); o.castShadow = o.receiveShadow = true; P.attach(o); continue; }
      E.attach(o);
    }
    disco.anisotropy = 8; const d = new THREE.Mesh(new THREE.CircleGeometry(2.71, 72), new THREE.MeshStandardMaterial({ map: disco, roughness: .82, envMapIntensity: .8 })); d.rotation.x = -Math.PI / 2; d.position.y = ALTO - .012; d.receiveShadow = true; P.add(d);
    // los reflejos de la carrocería son los del taller mismo
    const pm = new THREE.PMREMGenerator(this.R); P.visible = false; const env = pm.fromScene(E, .02, .1, 60, { position: new THREE.Vector3(0, 1.4, 0) }); P.visible = true; E.environment = env.texture; E.environmentIntensity = .8; pm.dispose();
    const s = new THREE.SpotLight(0xffd2a0, 125, 14, .50, .55, 1.6); s.position.set(2.4, 5.9, 3.6); s.target.position.set(0, .4, 0); s.castShadow = true; s.shadow.mapSize.set(this.sombra, this.sombra); s.shadow.camera.near = 2; s.shadow.bias = -.0012; s.shadow.normalBias = .02; s.shadow.radius = 5; E.add(s, s.target);
    const luz = (c, i, x, y, z) => { const l = new THREE.PointLight(c, i, 12, 1.8); l.position.set(x, y, z); E.add(l); return l; }; luz(0xff2a80, 26, .2, 2.4, -3.6); this.cian = luz(0x2ab4ff, 26, -4.6, 3.6, .6); luz(0xffe2c0, 9, 1.5, 2.2, 6);
    const mats = new Map(), copia = (x) => { if (!mats.has(x)) mats.set(x, x.clone()); return mats.get(x); };
    this.carros = this.DEF.map((q) => { // copias de vitrina: la misma malla, con pintura que lee la luz de aquí y no la del cuarto
      const a = this.AU.find((o) => o.d === q), c = a.g.clone(true); c.visible = false; c.position.set(0, ALTO, 0); c.rotation.set(0, 0, 0); const cu = c.children[0]; cu.rotation.set(0, 0, 0); cu.scale.setScalar(1); cu.visible = true;
      c.children.forEach((r, i) => { if (i) { r.visible = true; r.rotation.y = i > 2 ? -.34 : 0; r.children[0].rotation.x = 0; } }); c.traverse((o) => { if (o.isMesh) o.material = copia(o.material); }); this.GL.marca(c); P.add(c); return { g: c, cu };
    });
    this.listo = true;
  }
  entrar(k) { this.k = k; this.t = 0; this.cae = 9; this.cam.fov = 0; this.pend = -1; this.vuelta = 0; this.plato.rotation.y = -3.1; this.w = this.calmo ? 0 : 5.5; this.carros.forEach((c, i) => { c.g.visible = i === k; }); this.ver(); }
  // cambio de carrito: el piso da un envión, el que estaba se rompe en ladrillitos y el nuevo cae en su sitio
  pasar(k, lado) { k = (k + this.DEF.length) % this.DEF.length; if (k === this.k) return; this.k = k; this.pend = k; this.vuelta = this.calmo ? 0 : .16; this.w = this.calmo ? 0 : lado * 8.5; }
  ver() { this.L.du.ap.value = .55; this.L.u.uV.value = this.L.u.uBar.value = this.L.u.uHit.value = 0; }
  gira(dx) { this.w = 0; this.plato.rotation.y += dx * .009; this.tw = dx * .009; }
  suelta() { this.w = cl((this.tw || 0) * 60, -7, 7); this.tw = 0; }
  paso(dt) {
    this.t += dt; if (this.pend >= 0 && (this.vuelta -= dt) <= 0) { const k = this.pend; this.pend = -1; this.carros.forEach((c, i) => { c.g.visible = i === k; }); this.cae = 0; this.GL.t = 0; this.GL.espera = 0; this.GL.dispara(.85); this.S.fx.madera(1); this.S.fx.golpe(.35); }
    if (!this.agarrado) { const r = this.calmo ? 0 : .26 * Math.sign(this.w || 1); this.w = damp(this.w, r, 2.6, dt); this.plato.rotation.y += this.w * dt; }
    { const c = this.carros[this.k], t = this.cae += dt, q = this.calmo ? 0 : Math.exp(-t * 7) * Math.cos(t * 26); c.g.position.y = ALTO + (this.calmo ? 0 : .5 * Math.max(0, 1 - t / .13) ** 2); c.cu.scale.set(1 + q * .05, 1 - q * .09, 1 + q * .05); }
    const f = !this.calmo && Math.sin(this.t * .9) > .985 ? .35 + .65 * Math.abs(Math.sin(this.t * 40)) : 1; for (const [m, c] of this.luces) m.color.copy(c).multiplyScalar(f); this.cian.intensity = 26 * f; // el tubo cian falla de vez en cuando
    const W = innerWidth, H = innerHeight, v = W / H < .9, c = this.cam; this.px = damp(this.px, this.mx, 4, dt); this.py = damp(this.py, this.my, 4, dt); c.aspect = W / H; c.fov = v ? 40 : 37;
    const r = v ? cl(4.9 / (2 * Math.tan(c.fov * Math.PI / 360) * W / H), 9, 16) : Math.max(9.9, 17.6 / (W / H)), a = -.10 + this.px * .10 + Math.sin(this.t * .22) * (this.calmo ? 0 : .04); c.position.set(Math.sin(a) * r, 2.75 - this.py * .35, Math.cos(a) * r); c.lookAt(0, v ? 1.7 : 2.2, 0); if (v) c.setViewOffset(W, H, 0, H * .15, W, H); else c.setViewOffset(W, H, W * .135, 0, W, H); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.L.du.foc.value = r - .9;
  }
}
