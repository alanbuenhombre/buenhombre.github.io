// Glitch del camión: en los momentos de fricción el cuerpo se rebana en ladrillitos azules llenos de código y se vuelve a armar.
// Trabaja sobre la imagen ya dibujada y solo donde está el camión: el fondo no se toca y la física tampoco.
import * as THREE from 'three';

const CAPA = 2, FILAS = 24, SIG = '01=0{}1#+0;1<>0/';
function letras() {
  const c = document.createElement('canvas'); c.width = 16 * SIG.length; c.height = 24; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, 24); x.fillStyle = '#fff'; x.font = '700 22px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...SIG].forEach((s, i) => x.fillText(s, i * 16 + 8, 12.5)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}
export class Glitch {
  constructor(lente) {
    this.l = lente; this.t = this.d = this.amp = 0; this.espera = 0; this.z = [-1, 1];
    this.mas = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.sal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.solo = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float z;void main(){vec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;void main(){gl_FragColor=vec4(z,0.,0.,1.);}' });
    this.u = { t: { value: null }, mk: { value: this.mas.texture }, gy: { value: letras() }, td: lente.du.td, nr: lente.du.nr, fr: lente.du.fr, uA: { value: 1 }, uG: { value: 0 }, uS: { value: 0 }, uC: { value: new THREE.Vector2() }, uH: { value: .3 }, uZ: { value: new THREE.Vector2() }, uE: { value: 1 } };
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D t,mk,gy,td;uniform float nr,fr,uA,uG,uS,uH,uE;uniform vec2 uC,uZ;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float zz(vec2 u){float d=texture2D(td,u).x*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}
      vec2 uvDe(vec2 q){return uC+q*uH/vec2(uA,1.);}
      float ahi(vec2 u){float m=texture2D(mk,u).r;return m>0.&&m<zz(u)*1.03+.12?1.:0.;} // nada que esté delante del camión se contagia
      void main(){vec3 c=texture2D(t,vUv).rgb;vec2 q=(vUv-uC)*vec2(uA,1.)/uH;if(abs(q.x)>1.6||abs(q.y)>1.1){gl_FragColor=vec4(c,1.);return;}
        float bh=1./${FILAS}.,fy=floor(q.y/bh),r=h(vec2(fy,uS)),r2=h(vec2(fy*1.7,uS+9.)),yb=(fy+.5)*bh+(r-.5)*.16;
        float zo=step(uZ.x,yb)*step(yb,uZ.y);
        float ha=0.;for(int i=0;i<10;i++){float a=float(i)*2.4;ha+=ahi(uvDe(q+vec2(cos(a),sin(a))*(.03+.018*float(i))));}
        c+=vec3(.05,.035,.34)*uE*uG*ha*.1*smoothstep(uZ.x-.15,uZ.x+.1,q.y)*smoothstep(uZ.y+.15,uZ.y-.1,q.y);
        if(zo>.5){
          float bw=bh*2.2,co=(r-.5)*uG*(.05+.20*step(.80,r2)),xo=r2*bw;vec2 s=vec2(q.x-co,q.y);float ix=floor((s.x+xo)/bw);vec2 ce=vec2((ix+.5)*bw-xo,(fy+.5)*bh);
          float den=max(ahi(uvDe(ce)),ahi(uvDe(ce+vec2(co,0.))));
          if(den>.5){
            vec3 o=mix(texture2D(t,uvDe(s)).rgb,texture2D(t,uvDe(ce)).rgb,.55)*2.7;float l=dot(o,vec3(.3,.55,.15));l=l/(1.+l);float k=h(vec2(ix,fy)+uS*3.);
            vec3 az=mix(vec3(.004,.02,.16),vec3(.02,.30,1.15),smoothstep(.02,.42,l));az=mix(az,vec3(.30,1.15,1.5),smoothstep(.40,.78,l));
            if(k>.93)az=vec3(1.2,.06,.62)*(.35+l);else if(k>.84)az=vec3(.34,.10,1.2)*(.35+l);
            vec3 n=mix(o*vec3(.62,.72,1.15),az,mix(.60,.94,h(vec2(floor(ix*.25),floor(fy*.34)+uS))));
            vec2 f=vec2(fract((s.x+xo)/bw),fract(q.y/bh));n*=.72+.5*k;n*=mix(.22,1.,smoothstep(.0,.16,f.y)*smoothstep(0.,.07,f.x));
            float gw=bh*.92,gx=q.x/gw,gi=floor(gx),gk=h(vec2(gi,fy*3.1)+uS);
            if(gk>.52&&h(vec2(floor(gi*.2),fy)+uS)>.35){vec2 gu=vec2((floor(gk*97.)+clamp(fract(gx),.04,.96)),0.);gu.x=fract(gu.x/${SIG.length}.);n+=vec3(.75,1.05,1.5)*smoothstep(.25,.7,texture2D(gy,vec2(gu.x,f.y)).r)*1.5;}
            c=mix(c,n*uE,uG>.02?1.:0.);
          }
        }
        gl_FragColor=vec4(c,1.);}` });
  }
  marca(g) { g.traverse((o) => { if (o.isMesh) o.layers.enable(CAPA); }); } // lo que puede romperse
  desmarca(g) { g.traverse((o) => { if (o.isMesh) o.layers.disable(CAPA); }); }
  // fuerza de 0 a 1; `calma` es el descanso mínimo antes de otro glitch de fricción, para que no canse
  dispara(f, calma = 0) { if (calma && this.espera > 0) return false; if (this.t > 0 && this.amp > f) return false; this.amp = f; this.d = this.t = .20 + f * .34; this.espera = Math.max(calma, f < .6 ? 3 : 1.2); const z = -.55 + Math.random() * .6; this.z = f > .6 ? [-.75, .75] : [z, z + .25 + f * .4]; return true; }
  paso(dt) { this.espera -= dt; if (this.t > 0) this.t = Math.max(0, this.t - dt); }
  // se llama con la escena ya dibujada; devuelve la imagen que sigue por el lente
  aplica(r, scene, cam, pos, calmo) {
    if (this.t <= 0) return null; const L = this.l, U = this.u, w = Math.max(2, L.w >> 1), h = Math.max(2, L.h >> 1); if (this.mas.width !== w || this.mas.height !== h) this.mas.setSize(w, h); if (this.sal.width !== L.w || this.sal.height !== L.h) this.sal.setSize(L.w, L.h);
    const bg = scene.background, om = scene.overrideMaterial, la = cam.layers.mask, sh = r.shadowMap.autoUpdate; scene.background = null; scene.overrideMaterial = this.solo; cam.layers.set(CAPA); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.mas); r.setClearColor(0, 0); r.clear(); r.render(scene, cam);
    scene.background = bg; scene.overrideMaterial = om; cam.layers.mask = la; r.shadowMap.autoUpdate = sh;
    const v = this.v ||= new THREE.Vector3(), d = v.copy(pos).distanceTo(cam.position); v.project(cam); U.uC.value.set(v.x * .5 + .5, v.y * .5 + .5); U.uH.value = 2.7 / (2 * d * Math.tan(cam.fov * Math.PI / 360)); U.uA.value = L.w / L.h; U.uE.value = 1.35 / L.u.uExp.value;
    const k = 1 - this.t / this.d, e = (a, b) => { const x = Math.max(0, Math.min(1, (k - a) / (b - a))); return Math.round(x * 6) / 6; }, [a, b] = this.z; U.uZ.value.set(a + (b - a) * e(.5, 1), a + (b - a) * e(-.12, .34)); // sube por el cuerpo y se arma desde abajo
    U.uG.value = calmo ? .15 : .35 + .65 * this.amp; U.uS.value = calmo ? 3 : Math.floor(performance.now() / 72) % 97; U.t.value = L.main.texture; L.pass(this.m, this.sal); return this.sal;
  }
}
