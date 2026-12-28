// Luz del cuarto. Los objetos fijos traen la luz horneada en Blender (Cycles);
// los que se mueven la leen de esos mismos mapas, así que un carro bajo la cama se oscurece de verdad.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const SOL = new THREE.Vector3(-0.35, -0.5, 0.9).normalize();
export const uni = {
  tInd: { value: null }, tSol: { value: null }, uMInd: { value: 1 }, uMSol: { value: 1 }, uRef: { value: new THREE.Vector3(1, 1, 1) }, uSolC: { value: new THREE.Vector3(1, 1, 1) },
  uT: { value: 0 }, uCar: { value: new THREE.Vector3() },
};
const GL = /* glsl */`
uniform sampler2D tInd,tSol;uniform float uMInd,uMSol,uT;uniform vec3 uRef,uCar,uSolC;varying vec3 vWP;
vec2 luv(vec2 p){return vec2((p.x+65.)/130.,1.-(p.y+55.)/110.);}
vec3 dec(vec3 c,float m){return c*c*m;}
vec3 indAt(vec2 p){return dec(texture2D(tInd,luv(p)).rgb,uMInd);}
vec3 solAt(vec3 p){vec2 q=p.xz+vec2(-.35,.9)*max(p.y,0.)/.5;return clamp(dec(texture2D(tSol,luv(q)).rgb,uMSol)/uSolC,0.,1.3);}
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
function hook(m, { pre = '', color = '', ind, sol, vert = '', vpre = '', rough = '', post = '', extra = {} }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, extra);
    s.vertexShader = 'varying vec3 vWP;\n' + vpre + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp4=instanceMatrix*wp4;
      #endif
      vWP=(modelMatrix*wp4).xyz;`);
    s.fragmentShader = GL + pre + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + color)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=' + (sol || 'solAt(vWP)') + ';'))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + (ind || `{vec3 k=indAt(vWP.xz)/mix(vec3(dot(uRef,vec3(.33))),uRef,.55);k=mix(vec3(dot(k,vec3(.33))),k,.45);iblIrradiance*=k;float kl=clamp(dot(k,vec3(.33)),.06,1.6);radiance*=mix(kl,1.,.25);
      #ifdef USE_CLEARCOAT
        clearcoatRadiance*=mix(kl,1.,.25);
      #endif
      }`))
      .replace('#include <opaque_fragment>', post + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => pre + color + (ind || '') + vert + rough + post;
  return m;
}
export const dinamico = (m, o = {}) => hook(m, o);

// Material de lo fijo: la luz horneada va como emisión y encima solo se suma el reflejo.
// `nor` (opcional) es un mapa de relieve: las arrugas y costuras del inflable solo afectan el reflejo, la luz ya las trae.
export function horneado(tex, M, rough, spec, nor) {
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: rough, metalness: 0, emissive: 0xffffff, emissiveMap: tex, envMapIntensity: spec });
  if (nor) { m.normalMap = nor; m.normalScale.setScalar(.45); }
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `vec3 em=texture2D(emissiveMap,vEmissiveMapUv).rgb;totalEmissiveRadiance=em*em*${M.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'h' + M + rough + (nor ? 'n' : '');
  return m;
}
const PISO = { sol: 'dec(texture2D(tSol,luv(vWP.xz)).rgb,uMSol)/uSolC', ind: 'iblIrradiance=indAt(vWP.xz)*PI;' };

export function madera(map, nrm, aniso, reflejo) {
  const geo = new THREE.PlaneGeometry(130, 110);
  for (const t of [map, nrm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(130 / 32, 110 / 32); t.anisotropy = aniso; }
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nrm, normalScale: new THREE.Vector2(.55, .55), roughness: .42, envMapIntensity: reflejo ? 0 : .55 });
  let mesh, extra = {}, pre = '', post = '';
  if (reflejo) {
    mesh = new Reflector(geo, { textureWidth: reflejo, textureHeight: Math.round(reflejo * .56), clipBias: 0, multisample: 0 });
    const rt = mesh.getRenderTarget(); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
    extra = { tRef: { value: rt.texture }, uTM: mesh.material.uniforms.textureMatrix };
    pre = 'uniform sampler2D tRef;uniform mat4 uTM;\n';
    post = `{vec4 q=uTM*vec4(vWP.x,-vWP.z,0.,1.);vec2 u=q.xy/q.w;vec3 V=normalize(cameraPosition-vWP);vec3 nn=(texture2D(normalMap,vNormalMapUv).xyz*2.-1.);
      u+=nn.xy*vec2(.02,.05);float j=hh(gl_FragCoord.xy)-.5;vec3 r=vec3(0.);
      for(int i=0;i<4;i++){float t=(float(i)+.5+j)/4.;r+=min(textureLod(tRef,u+vec2(0.,-t*.030),1.2+t*2.6).rgb,vec3(9.));}
      float F=.045+.75*pow(1.-max(V.y,0.),4.);outgoingLight+=r*.25*F*(1.-.5*smoothstep(.0,.35,1.-nn.z));}`;
    mesh.material = m;
    if (reflejo < 800) { const f = mesh.onBeforeRender; let n = 0; mesh.onBeforeRender = (...a) => { if (n++ % 2 === 0) f.apply(mesh, a); }; } // en celular el reflejo se renueva cada dos cuadros
  } else mesh = new THREE.Mesh(geo, m);
  hook(m, { ...PISO, pre, post, extra });
  mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true;
  return mesh;
}

export function tapete(map, R, capas, aniso) {
  map.anisotropy = aniso;
  const g = new THREE.Group(), w = R[2] - R[0], h = R[3] - R[1], cx = (R[0] + R[2]) / 2, cz = (R[1] + R[3]) / 2;
  const base = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0 });
  hook(base, { ...PISO, color: 'float fz=1.-smoothstep(10.,26.,distance(vWP,cameraPosition));diffuseColor.rgb*=mix(1.,.62+.5*hh(floor(vWP.xz*26.)),fz)*mix(1.,.75,fz*' + (capas ? '1.' : '0.') + ');' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), base); m.rotation.x = -Math.PI / 2; m.position.set(cx, .10, cz); m.receiveShadow = true; g.add(m);
  const lado = new THREE.Mesh(new THREE.BoxGeometry(w + .12, .1, h + .12), dinamico(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 1 }))); lado.position.set(cx, .049, cz); lado.receiveShadow = true; g.add(lado);
  if (capas) { // pelo del tapete: capas finas que se descartan por fibra
    const S = 34, pg = new THREE.PlaneGeometry(S, S); pg.rotateX(-Math.PI / 2);
    const pm = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 0 });
    hook(pm, {
      ...PISO, vpre: 'varying float vL;varying vec2 vR;\n',
      vert: `vL=(float(gl_InstanceID)+1.)/${capas}.;`,
      pre: 'varying float vL;\n', extra: {},
      color: `{vec2 r=vWP.xz;if(r.x<${R[0]}.+.1||r.x>${R[2]}.-.1||r.y<${R[1]}.+.1||r.y>${R[3]}.-.1)discard;
        float d=distance(r,cameraPosition.xz);vec2 b=r+vec2(sin(r.y*3.1),cos(r.x*2.7))*.035*vL;
        vec2 c=b*15.,i=floor(c),f=fract(c)-.5;float h=hh(i);vec2 o=(vec2(hh(i+3.),hh(i+9.))-.5)*.5;
        float len=.35+.65*h;float th=.50*(1.-vL/len);if(vL>len||length(f-o)>th+.02||d>16.*(1.-.55*vL))discard;
        diffuseColor.rgb=texture2D(map,vec2((r.x-(${R[0]}.))/${w}.,1.-(r.y-(${R[1]}.))/${h}.)).rgb*(.55+.75*vL)*(.8+.4*h);}`,
    });
    const im = new THREE.InstancedMesh(pg, pm, capas), M = new THREE.Matrix4();
    for (let i = 0; i < capas; i++) im.setMatrixAt(i, M.makeTranslation(0, .10 + (i + 1) / capas * .15, 0));
    im.frustumCulled = false; im.receiveShadow = true; im.layers.set(1); im.name = 'pelo'; g.add(im); g.pelo = im;
  }
  return g;
}

/* ---------- Pase de cámara: bloom, foco macro, desenfoque de velocidad, color ---------- */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Lente {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const S = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float;varying vec2 vUv;' + fs, uniforms: u, depthTest: false, depthWrite: false });
    const o = { type: THREE.HalfFloatType };
    this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: q.msaa }); this.main.depthTexture = new THREE.DepthTexture(4, 4); this.main.depthTexture.type = THREE.UnsignedIntType;
    this.mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, o)); this.ups = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, o)); this.dof = new THREE.WebGLRenderTarget(4, 4, o);
    this.down = S(`uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);float w=0.;
      for(int i=0;i<4;i++){vec2 o=(vec2(float(i%2),float(i/2))-.5)*2.;vec3 s=texture2D(t,vUv+o*px).rgb;if(k>.5)s=min(s,vec3(24.));float a=k>.5?1./(1.+max(s.r,max(s.g,s.b))):1.;c+=s*a;w+=a;}gl_FragColor=vec4(c/w,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.up = S(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(t,vUv+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*.92,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    const dz = 'uniform sampler2D td;uniform float nr,fr,foc,ap;float zz(vec2 u){float d=texture2D(td,u).x*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}float coc(float z){float c=(z-foc)/z*ap;return clamp(c>0.?max(c-.08,0.):c*1.4,-1.,1.);}';
    this.du = { td: { value: this.main.depthTexture }, nr: { value: .1 }, fr: { value: 400 }, foc: { value: 5 }, ap: { value: .8 } };
    this.dofM = S(dz + `uniform sampler2D t;uniform vec2 px;void main(){float c0=abs(coc(zz(vUv)));vec3 s=vec3(0.);float w=0.;
      for(int i=0;i<${q.nd};i++){float f=float(i)+.5,r=sqrt(f/${q.nd}.),a=f*2.39996;vec2 u=vUv+vec2(cos(a),sin(a))*r*px*9.;float z=zz(u),c=abs(coc(z));float k=smoothstep(r-.3,r+.12,c)+.015;vec3 q=min(texture2D(t,u).rgb,vec3(14.));k*=1.+.25*min(dot(q,vec3(.33)),4.);s+=q*k;w+=k;}
      gl_FragColor=vec4(s/w,smoothstep(.04,.38,c0));}`, { ...this.du, t: { value: null }, px: { value: new THREE.Vector2() } });
    this.fin = S(dz + `uniform sampler2D t,bl,dofT;uniform vec2 px;uniform float uV,uT,uAsp,uHit,uFade,uBar,uExp,uSat;uniform vec2 uB;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      vec3 agx(vec3 c){const mat3 a=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
        const mat3 b=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
        c=a*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;
        c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.38));l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*uSat;return clamp(b*c,0.,1.);}
      vec3 px3(vec2 u,vec2 ca){vec3 s=vec3(texture2D(t,u-ca).r,texture2D(t,u).g,texture2D(t,u+ca).b);vec4 d=texture2D(dofT,u);return mix(s,d.rgb,d.a);}
      void main(){vec2 d=vUv-vec2(.5,.52);float r=length(d*vec2(uAsp,1.));
        float mk=smoothstep(.55,1.25,length((vUv-uB)*vec2(uAsp,1.)/vec2(.30,.34)));float k=uV*smoothstep(.12,.8,r)*mk*.065;vec2 ca=d*(.0014+uHit*.014)*r*2.;vec3 c=vec3(0.);
        float j=h(gl_FragCoord.xy+fract(uT)*61.);
        if(k<.0008)c=px3(vUv,ca);else{for(int i=0;i<${q.n};i++){vec2 u=vUv-d*((float(i)+j)/${q.n}.*k);c+=px3(u,ca);}c/=${q.n}.;}
        c=mix(c,texture2D(bl,vUv).rgb*.22,.11);
        c*=uExp*(1.-.55*pow(r*.95,2.2));c=agx(c);
        c+=(h(gl_FragCoord.xy+fract(uT*7.)*311.)-.5)*.028;c*=1.-uFade;c*=step(uBar,vUv.y)*step(vUv.y,1.-uBar);
        gl_FragColor=vec4(c,1.);}`, { ...this.du, t: { value: null }, bl: { value: null }, dofT: { value: null }, px: { value: new THREE.Vector2() }, uV: { value: 0 }, uT: uni.uT, uAsp: { value: 1 }, uHit: { value: 0 }, uFade: { value: 1 }, uBar: { value: 0 }, uExp: { value: .5 }, uSat: { value: 1.28 }, uB: { value: new THREE.Vector2(.5, .4) } });
    this.u = this.fin.uniforms;
  }
  size(w, h) {
    this.w = w; this.h = h; this.main.setSize(w, h); this.dof.setSize(w >> 1, h >> 1); this.u.uAsp.value = w / h;
    this.mips.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); this.ups.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; this.du.nr.value = cam.near; this.du.fr.value = cam.far;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    const im = (this.extra && this.extra(r, scene, cam)) || this.main; let src = im; const D = this.down.uniforms;
    this.mips.forEach((m, i) => { D.t.value = src.texture; D.px.value.set(.5 / src.width, .5 / src.height); D.k.value = i ? 0 : 1; this.pass(this.down, m); src = m; });
    let hi = this.mips[5]; const Q = this.up.uniforms;
    for (let i = 4; i >= 0; i--) { Q.t.value = hi.texture; Q.px.value.set(1 / hi.width, 1 / hi.height); Q.b.value = this.mips[i].texture; this.pass(this.up, this.ups[i]); hi = this.ups[i]; }
    this.dofM.uniforms.t.value = this.mips[0].texture; this.dofM.uniforms.px.value.set(1.6 / 900 * (this.h / this.w), 1.6 / 900); this.pass(this.dofM, this.dof);
    this.u.t.value = im.texture; this.u.bl.value = hi.texture; this.u.dofT.value = this.dof.texture; this.pass(this.fin, null);
  }
}
