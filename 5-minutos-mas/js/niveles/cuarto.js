// Nivel 1: el cuarto de juegos. Todo lo que es propio de este lugar vive aquí; las reglas de la carrera están en main.js.
// Todos los niveles comparten la medida del piso: x de -65 a 65, z de -55 a 55 (los mapas de luz dependen de eso).
export default {
  datos: 'mundo.json', malla: 'cuarto_c.glb', panorama: 'env.hdr',
  // [archivo, es color]
  tex: { tap: ['tapete.webp', true], mad: ['madera.webp', true], madn: ['madera_n.jpg', false], ind: ['luz_ind.jpg', false], sol: ['luz_sol.jpg', false], rampa: ['rampa.jpg', false], juguetones: ['juguetones.webp', false], ciudad: ['ciudad.webp', false], dino: ['dino.jpg', false], dino_n: ['dino_n.jpg', false], muebles: ['muebles.jpg', false], envolvente: ['envolvente.jpg', false], p1: ['p1.png', true], p2: ['p2.png', true], portal: ['portal.png', true] },
  horneadas: { envolvente: [.95, 0], muebles: [.6, .35], juguetones: [.38, .8], ciudad: [.34, .8], rampa: [.3, .9], dino: [.26, 1, 'dino_n'] }, // aspereza, brillo y, si tiene, textura de relieve
  sinSombra: ['rampa', 'juguetones'],
  limites: [-64, 64, -54, 53], camara: [-64, 64, -54, 53.4], meta: 16,
  techo: (x, z) => (x < -36 && x > -64 && z < -2 && z > -48 ? 5.5 : 99), // bajo la cama la cámara se agacha
  // rampa de lanzamiento: siempre se recorre hacia -x. `tramo` es dónde los rivales se centran; `vacio`, donde nadie reaparece
  salto: { z: -36, tramo: [178, 216], vacio: [258, 320], bloque: [17.5, 1.5, -36, 8, 3, 2.6], subeV: 21.5, subeY: 13.2, tomas: [[-25, 1.3, -33.9, -1.5, 0, 0], [-15, 19, -31, -2, -3, 1]] },
  // [x, z, medio x, medio z, giro, alto]
  cajas: [
    [61.4, 21.5, 3.6, 24, 0, 60], [-5.5, -22, 6.6, 4.9, 0, 6.5], [-29.5, -49, 5.6, 5.2, 0, 17], [24, -50, 8.2, 3.6, 0, 11], [-3, -47, 9.4, 3.3, -.15, 6.5],
    [-37.5, -3.5, 1.6, 1.6, 0, 13], [-62.5, -3.5, 1.6, 1.6, 0, 13], [-37.5, -46.5, 1.6, 1.6, 0, 18], [-62.5, -46.5, 1.6, 1.6, 0, 18],
    [44, 46, 5, 1.7, 0, 15], [52, 42, 5, 1.7, 0, 9], [-16, 50, 5, 1.7, 0, 12], [-62, 46, 5, 1.7, 0, 9],
    [-12, 9.5, 1.3, 2.4, 0, 3.4], [-12, 3.9, 1.3, 2.4, .05, 3.4], [-12, -1.7, 1.3, 2.4, .1, 3.4],
    [-8, 35.1, 1.55, .8, 0, 9.5], [-8, 44.9, 1.55, .8, 0, 9.5], [57, 48.6, 6, 1.6, 0, 3.2],
    [-52 + Math.sin(.3) * 6.5, 6 + Math.cos(.3) * 6.5, .6, 6.5, .3, 1.3],
  ],
  circ: [[38.8, 22.5, 3.9, 8], [2, -36, 5.7, 9], [-22, -49, 5.2, 10], [-8, -50, 3.2, 6], [56, -46, 8.2, 23], [-38, 11, 4.3, 14], [40.5, -48.6, 6.6, 16]],
  decorar({ THREE, Z, A, K, T, CAL, an, uni, mix, madera, tapete }) {
    const cartel = (t, x, y, z, w, h, ry, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k * 1.15) })); m.position.set(x, y, z); m.rotation.y = ry; Z.add(m); };
    cartel(T.p1, -64.6, 34, 24, 21, 28, Math.PI / 2, .16); for (const s of [-1, 1]) cartel(T.portal, -8 + s * 1.74, 9.3, 40, 10.4, 3.12, s * Math.PI / 2, 1.5); cartel(T.p2, -20, 40, -54.6, 18, 24, 0, .09);
    Z.add(A.piso = madera(T.mad, T.madn, an, CAL.refl)); Z.add(A.tap = tapete(T.tap, K.RUG, CAL.pelo, an));
    // cielo tras la ventana
    const v = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), new THREE.MeshBasicMaterial({ color: new THREE.Color(.012, .026, .085) })); v.position.set(28, 40, -75); Z.add(v);
    // haces de luna desde la ventana
    const hg = new THREE.BufferGeometry(), hv = [], hu = []; for (let i = 0; i < 9; i++) { const x = 8 + i * 5; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const y = mix(59, 21, b), t = a * y / .5; hv.push(x - .35 * t, y - .5 * t, -55 + .9 * t); hu.push(a, b); } }
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hv, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2));
    const hm = new THREE.Mesh(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: uni, vertexShader: 'varying vec2 v;varying vec3 p;void main(){v=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;varying vec3 p;uniform float uT;void main(){float d=distance(p,cameraPosition);float a=smoothstep(0.,.12,v.y)*smoothstep(1.,.88,v.y)*(1.-v.x*.75)*smoothstep(2.,16.,d);a*=.7+.3*sin(p.y*.35+p.x*.2+uT*.25);gl_FragColor=vec4(vec3(.05,.10,.30)*a*.085,1.);}' })); hm.layers.set(1); hm.renderOrder = 6; Z.add(hm);
  },
  colocar({ K, suelta, PAL, grandes }) {
    const mu = (s, filas, cols, lat = 0) => { const g = 'm' + s, p = K.en(s, lat); for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) { const l = (c - (cols - 1) / 2) * 1.54; suelta('cubo', p.x - p.tz * l, .87 + r * 1.51, p.z + p.tx * l, p.yaw, PAL[(r * 3 + c * 5) % 8], 1, g, s); } };
    mu(48, 3, 4, .3); mu(263, 3, 3, -1); mu(497, 3, 4, 0);
    for (let i = 0; i < 14; i++) { const s = 118 + i * 1.35, p = K.en(s, -2.4); suelta('domino', p.x, 1.31, p.z, p.yaw, PAL[i % 2 ? 4 : 3], 1, 'd1', s); }
    for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const p = K.en(336 + r * 1.5, (c - r / 2) * 1.5); suelta('bolo', p.x, 1.56, p.z, 0, 0xefece4, 1, 'b', 336); }
    for (const [s, l] of [[78, 2.6], [96, -2.7], [150, 2.6], [186, -2.6], [228, 2.7], [282, 2.5], [352, -2.7], [376, 2.6], [424, 2.7], [448, -2.7], [518, 2.6]]) { const p = K.en(s, l); suelta('cono', p.x, .80, p.z, 0, 0xffffff, 1, 'c' + s, s); }
    for (const [s, l] of [[92, -1.3], [196, 1.5], [199, -1.3], [306, 1.6], [372, 1.4], [398, -1.6], [476, 1.5]]) { const p = K.en(s, l); suelta('bomba', p.x, 1.35, p.z, s, 0xffffff, 1.12, 'p' + s, s); }
    for (let y = 0; y < 6; y++) for (const l of [-3.9, 3.9]) { const p = K.en(484, l); suelta(y % 3 === 2 ? 'cilindro' : 'cubo', p.x, .87 + y * 1.62, p.z, p.yaw, PAL[(y + (l > 0 ? 2 : 0)) % 8], 1, 't' + l, 484); }
    grandes([2.1, 2.4, 1.9, 2.3]);
  },
  // sorpresa de la segunda vuelta: bombas gigantes cruzan el tapete. Devuelve true cuando ya ocurrió
  sorpresa({ a, PE, aviso, ono, rnd }) {
    if (a.lap !== 2 || a.idx <= 14 || a.idx >= 30) return false;
    aviso('¡Ojo con las bombas!', 'p'); ono('ruedan'); [[47, 38.4, -13], [50, 41.6, -15], [44, 40.4, -10], [55, 39.6, -16]].forEach(([x, z, vx], i) => { const o = PE[i]; o.oculto = false; o.b.position.set(x, 3 + i * .5, z); o.b.velocity.set(vx, 0, rnd(-.6, .6)); o.b.wakeUp(); });
    return true;
  },
};
