// Bombas de juguete: bola negra brillante, tapa dorada y mecha encendida que se acorta al acercarse el camión.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dinamico } from './luz.js';

const MECHA = new THREE.CatmullRomCurve3([[0, 1.05, 0], [.02, 1.32, .02], [.17, 1.56, .05], [.43, 1.63, .02], [.62, 1.80, -.07]].map((p) => new THREE.Vector3(...p)));
export const punta = (t, o) => MECHA.getPointAt(Math.max(0, Math.min(1, t)), o); // dónde va la chispa, en medidas de la bomba

function pieza(g, color, t) { // t: posición a lo largo de la mecha; -1 es la bola y -2 la tapa
  g = g.toNonIndexed(); const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3), aT = new Float32Array(n), uv = g.attributes.uv;
  for (let i = 0; i < n; i++) { const k = typeof t === 'number' ? 1 : .72 + .28 * Math.sign(Math.sin((uv.getX(i) * 26 + uv.getY(i)) * Math.PI * 2)); col.set([c.r * k, c.g * k, c.b * k], i * 3); aT[i] = typeof t === 'number' ? t : uv.getX(i); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aT', new THREE.BufferAttribute(aT, 1)); return g;
}
export function bomba(n) {
  const torno = (p) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 32);
  const g = mergeGeometries([
    pieza(new THREE.SphereGeometry(1, 40, 28), 0x0a0a0d, -1),
    pieza(torno([[.44, .84], [.44, .93], [.41, .96], [.36, .97], [.35, 1.10], [.31, 1.14], [.12, 1.14], [.10, 1.08], [0, 1.08]]), 0xc9962e, -2),
    pieza(new THREE.TubeGeometry(MECHA, 26, .075, 8), 0xf3e3bd, 'mecha'),
  ]);
  const ab = new THREE.InstancedBufferAttribute(new Float32Array(n * 2).fill(1), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aB', ab); // x: mecha que queda, y: brillo del aviso
  const m = dinamico(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: 1, clearcoatRoughness: .06 }), {
    vpre: 'attribute float aT;attribute vec2 aB;varying float vT;varying vec2 vB;\n', vert: 'vT=aT;vB=aB;', pre: 'varying float vT;varying vec2 vB;\n',
    color: 'if(vT>vB.x)discard;if(vT>0.)diffuseColor.rgb*=mix(.06,1.,smoothstep(.02,.16,vB.x-vT));',
    post: 'if(vT>=0.)outgoingLight+=vec3(7.,2.1,.3)*smoothstep(.09,0.,vB.x-vT);else if(vT>-1.5){float fr=1.-max(dot(normal,normalize(vViewPosition)),0.);outgoingLight+=vec3(1.35,.045,.03)*pow(fr,3.4)*(.35+.65*vB.y);}',
  });
  const im = new THREE.InstancedMesh(g, m, n); im.aB = ab; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
}
