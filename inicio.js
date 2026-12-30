/* Suavidad: todo se mueve con resortes que siguen el scroll normal de la página. No cambia textos, fotos ni orden. */
(()=>{
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const tarjetas=[...document.querySelectorAll('.svc')],nav=document.querySelector('.svx'),enl=[...nav.querySelectorAll('a')];
const hojas=tarjetas.map(c=>({img:c.querySelector('.svc-m img'),cap:c.querySelector('figcaption'),txt:[...c.querySelectorAll('.svc-b>*')]}));
/* Escribe en cada pieza solo si cambió: así el navegador recalcula lo mínimo. */
const antesDe=new WeakMap(),pon=(el,p,v)=>{ let m=antesDe.get(el); if(!m) antesDe.set(el,m={}); if(m[p]!==v){ m[p]=v; el.style[p]=v; } };
const bruma=document.createElement('div'); bruma.className='bruma'; bruma.setAttribute('aria-hidden','true'); document.body.prepend(bruma);
const gota=document.createElement('span'); gota.className='gota'; gota.setAttribute('aria-hidden','true'); nav.append(gota);
/* Resorte: x sigue a la meta con velocidad propia. */
const R=(k,c,x=0)=>({x,v:0,k,c,a(m,dt){ this.v+=((m-this.x)*this.k-this.v*this.c)*dt; this.x+=this.v*dt; return this.x; }});
const E=tarjetas.map(()=>({y:R(95,15),y2:R(60,11),e:quieto?1:0,vista:quieto})),V=enl.map((_,i)=>R(110,19,i?0:1)),cab=R(210,25),cola=R(105,18); let sel=0,tops=[],pos=[],vh=1,ys=scrollY,s=R(26,9),listo=false;
const medir=()=>{ vh=innerHeight; tops=tarjetas.map(c=>{ const t=c.style.transform; c.style.transform='none'; const r=c.getBoundingClientRect(); c.style.transform=t; return [r.top+scrollY,r.height]; }); pos=enl.map(a=>{ const b=a.querySelector('b'); const r=b.getBoundingClientRect(); return r.top+r.height/2-nav.getBoundingClientRect().top; }); if(!listo){ cab.x=cola.x=pos[0]||0; listo=true; } };
function cuadro(dt){ const y=scrollY,d=y-ys; ys=y; sel=0; tops.forEach(([t],i)=>{ if(t-y<=vh*.45) sel=i; });
  const vel=dt?lim(d/dt/2600,-1,1):0; s.a(vel,dt); let vivo=Math.abs(d)>0;
  tarjetas.forEach((c,i)=>{ const [t,h]=tops[i],cen=(t+h/2-y-vh/2)/vh,cerca=cen>-1.6&&cen<1.6,q=E[i];
    /* Las de abajo llegan un poco después: el espacio entre tarjetas se abre y se vuelve a cerrar. */
    const lag=quieto?0:lim(vel*(cen>0?74:26),-74,74); q.y.a(lag,dt); q.y2.a(quieto?0:lim(vel*34,-34,34),dt); if(t-y<vh*.86) q.vista=true; if(q.vista) q.e+=(1-q.e)*(1-Math.exp(-3.6*dt)); if(q.e>.999) q.e=1;
    if(!cerca) return; const z=hojas[i],lc=quieto?0:lim(cen,-1,1),e=q.e,y2=q.y2.x; pon(c,'transform',`translate3d(0,${q.y.x.toFixed(1)}px,0)`);
    pon(z.img,'transform',`translate3d(0,${(lc*1.6).toFixed(1)}%,0) scale(${(1.07-e*.05).toFixed(3)})`); pon(z.img,'filter',e<1?`blur(${((1-e)*16).toFixed(1)}px)`:'none'); pon(z.img,'opacity',(.25+e*.75).toFixed(2)); if(z.cap) pon(z.cap,'transform',`translate3d(0,${y2.toFixed(1)}px,0)`);
    z.txt.forEach((t,k)=>{ pon(t,'transform',`translate3d(0,${((1-e)*(k?36:22)+y2*(k?.7:.45)).toFixed(1)}px,0)`); pon(t,'opacity',(.15+e*.85).toFixed(2)); });
    if(Math.abs(q.y.v)>.4||Math.abs(q.y2.v)>.4||(q.vista&&q.e<1)) vivo=true; });
  if(pos[sel]){ const m=pos[sel]; if(quieto){ cab.x=cola.x=m; V.forEach((r,i)=>r.x=i===sel?1:0); } else { cab.a(m,dt); cola.a(m,dt); V.forEach((r,i)=>r.a(i===sel?1:0,dt)); } const a=Math.min(cab.x,cola.x),b=Math.max(cab.x,cola.x); gota.style.height=(6+Math.min(b-a,34)).toFixed(1)+'px'; gota.style.transform=`translate3d(0,${((cab.x+cola.x)/2-(6+Math.min(b-a,34))/2).toFixed(2)}px,0) scaleX(${(1-Math.min(b-a,34)/34*.28).toFixed(3)})`; enl.forEach((l,i)=>{ const v=lim(V[i].x,0,1.08).toFixed(3); if(l._v!==v) l.style.setProperty('--v',l._v=v); if(l._on===(i===sel)) return; l._on=i===sel; l.classList.toggle('on',i===sel); if(i===sel) l.setAttribute('aria-current','true'); else l.removeAttribute('aria-current'); }); if(Math.abs(cab.v)+Math.abs(cola.v)>.5) vivo=true; }
  pon(bruma,'transform',`translate3d(${(Math.sin(y/900)*14).toFixed(1)}%,0,0)`); return vivo||Math.abs(s.v)>.002; }
/* Solo trabaja mientras algo se mueve. */
let antes=0,rep=0,id=0; const bucle=ms=>{ const dt=Math.min(.05,(ms-antes)/1000||.016); antes=ms; const n=Math.ceil(dt/.017); let v=false; for(let i=0;i<n;i++) v=cuadro(dt/n)||v; rep=v?0:rep+1; if(rep<20) id=requestAnimationFrame(bucle); else id=0; };
const anda=()=>{ if(!id){ antes=performance.now(); rep=0; id=requestAnimationFrame(bucle); } };
/* Al elegir un caso en el índice, la página llega con frenado largo. Cualquier gesto lo cancela. */
let viaje=0; const corta=()=>cancelAnimationFrame(viaje); ['wheel','touchstart','keydown','pointerdown'].forEach(e=>addEventListener(e,corta,{passive:true}));
enl.forEach((a,i)=>a.addEventListener('click',e=>{ if(quieto) return; e.preventDefault(); corta(); const y0=scrollY,y1=tops[i][0]-84,t0=performance.now(),D=950+Math.min(500,Math.abs(y1-y0)*.12); history.replaceState(null,'',a.hash); const paso=n=>{ const t=lim((n-t0)/D),f=t<.18?t*t*5.2*.32:null,o=1-Math.pow(1-t,4); scrollTo({top:y0+(y1-y0)*o,behavior:'instant'}); if(t<1) viaje=requestAnimationFrame(paso); else tarjetas[i].querySelector('a').focus({preventScroll:true}); }; viaje=requestAnimationFrame(paso); }));
medir(); addEventListener('scroll',anda,{passive:true}); addEventListener('resize',()=>{ medir(); anda(); }); addEventListener('load',()=>{ medir(); anda(); }); document.fonts.ready.then(()=>{ medir(); anda(); }); anda();
window.suave={medir,tops:()=>tops};
})();

/* Resto de la página: entradas, carril del Lab, punto en Playbooks y lectura en Sobre mí. */
(()=>{
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches,$$=(s,r=document)=>[...r.querySelectorAll(s)];
/* Entradas, en grupos y con un paso entre una pieza y la siguiente. */
if(!quieto){ const grupos=['.hero-txt>*','.hsteps>li','#trabajo .sh>*','.lab-hd .sh>*','.tabs-r>*','.posts>li','.info-b>p','.ct .sh>*,.ct h2','.ct-row>div>*','.contacts>li'];
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('ya'); io.unobserve(e.target); } }),{rootMargin:'0px 0px -7% 0px'});
  grupos.forEach(g=>$$(g).forEach((el,i)=>{ el.classList.add('sv'); el.style.setProperty('--re',Math.min(i,5)*.09+'s'); io.observe(el); }));
  const iv=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.remove('lejos'); iv.unobserve(e.target); } }),{threshold:.25}); $$('.pj').forEach(p=>{ p.classList.add('lejos'); iv.observe(p); }); }
/* Carril del Lab: las tarjetas se separan un poco al correr y se vuelven a juntar. */
const rail=document.getElementById('rail'),pjs=$$('.pj',rail);
if(!quieto){ let xs=rail.scrollLeft,id=0,t0=0,q=0; const S=pjs.map(()=>({x:0,v:0}));
  const paso=ms=>{ const dt=Math.min(.034,(ms-t0)/1000||.016); t0=ms; const d=rail.scrollLeft-xs; xs=rail.scrollLeft; const vel=Math.max(-1,Math.min(1,d/dt/2400)); let vivo=d!==0; const c=xs+rail.clientWidth/2;
    for(let k=0;k<2;k++) pjs.forEach((p,i)=>{ const s=S[i],lado=(p._c-c)/rail.clientWidth,m=vel*36*(vel>0?Math.max(0,.5+lado):Math.max(0,.5-lado)); s.v+=((m-s.x)*90-s.v*15)*dt/2; s.x+=s.v*dt/2; });
    pjs.forEach((p,i)=>{ const s=S[i],t=s.x.toFixed(1); if(p._t!==t){ p._t=t; p.style.translate=t+'px 0'; } if(Math.abs(s.v)>.5||Math.abs(s.x)>.1) vivo=true; }); q=vivo?0:q+1; id=q<12?requestAnimationFrame(paso):0; };
  const mide=()=>pjs.forEach(p=>p._c=p.offsetLeft+p.offsetWidth/2); mide(); addEventListener('resize',mide); $$('.tabs button').forEach(b=>b.addEventListener('click',()=>{ requestAnimationFrame(mide); }));
  rail.addEventListener('scroll',()=>{ if(!id){ q=0; t0=performance.now(); id=requestAnimationFrame(paso); } },{passive:true}); }
/* Punto que se estira: sigue al renglón que se señala o, si no hay mouse encima, al que se está leyendo. */
const lista=document.querySelector('.posts'),items=$$('.post',lista),g=document.createElement('li'); g.className='gota'; g.setAttribute('role','presentation'); g.setAttribute('aria-hidden','true'); lista.append(g);
let pos=[],a={x:0,v:0},b={x:0,v:0},V=items.map((_,i)=>({x:i?0:1,v:0})),meta=0,fijo=-1,idp=0,tp=0,qp=0;
const res=(s,m,k,c,dt)=>{ s.v+=((m-s.x)*k-s.v*c)*dt; s.x+=s.v*dt; };
const pinta=()=>{ const lo=Math.min(a.x,b.x),hi=Math.max(a.x,b.x),h=6+Math.min(hi-lo,38); g.style.height=h.toFixed(1)+'px'; g.style.transform=`translate3d(0,${((lo+hi)/2-h/2).toFixed(1)}px,0)`; V.forEach((s,i)=>{ const v=Math.max(0,Math.min(1.08,s.x)).toFixed(3); if(items[i]._v!==v) items[i].style.setProperty('--v',items[i]._v=v); }); };
const anda=ms=>{ const dt=Math.min(.034,(ms-tp)/1000||.016)/2; tp=ms; for(let k=0;k<2;k++){ res(a,pos[meta],210,25,dt); res(b,pos[meta],105,18,dt); V.forEach((s,i)=>res(s,i===meta?1:0,110,19,dt)); } pinta(); qp=Math.abs(a.v)+Math.abs(b.v)>.5?0:qp+1; idp=qp<20?requestAnimationFrame(anda):0; };
const va=i=>{ meta=i; if(quieto){ a.x=b.x=pos[i]; V.forEach((s,k)=>s.x=k===i?1:0); pinta(); } else if(!idp){ qp=0; tp=performance.now(); idp=requestAnimationFrame(anda); } };
const leer=()=>{ if(fijo>=0) return fijo; let n=0; const l=innerHeight*.5; items.forEach((p,i)=>{ if(p.getBoundingClientRect().top<=l) n=i; }); return n; };
const midep=()=>{ const t=lista.getBoundingClientRect().top; pos=items.map(p=>{ const li=p.parentNode,e=p.querySelector('.post-t'),r=e.getBoundingClientRect(),d=getComputedStyle(li).translate.split(' ')[1]; return r.top-(parseFloat(d)||0)+Math.min(r.height,30)/2-t; }); a.x=b.x=pos[meta]; pinta(); };
items.forEach((p,i)=>{ ['pointerenter','focus'].forEach(e=>p.addEventListener(e,ev=>{ if(ev.pointerType==='touch') return; fijo=i; va(i); })); });
const suelta=()=>{ fijo=-1; va(leer()); }; lista.addEventListener('pointerleave',suelta); lista.addEventListener('focusout',e=>{ if(!lista.contains(e.relatedTarget)) suelta(); });
/* Sobre mí: solo la fila que se está leyendo va en negro. */
const filas=$$('.cap'),info=document.querySelector('.info-in'),bruma=document.querySelector('.bruma'),sobre=document.getElementById('sobre'),blog=document.getElementById('playbooks');
let pend=0; const mira=()=>{ pend=0; const n=leer(); if(n!==meta) va(n); const ancho=innerWidth>860,l=ancho?info.offsetHeight+innerHeight*.16:innerHeight*.55; let k=-1; const rs=filas.map(f=>f.getBoundingClientRect().top); rs.forEach((t,i)=>{ if(t<=l) k=i; }); filas.forEach((f,i)=>f.classList.toggle('lee',i===Math.max(0,k)));
  /* La bruma azul acompaña inicio, casos y Playbooks; se apaga donde el fondo ya es sólido. */
  bruma.classList.toggle('si',sobre.getBoundingClientRect().top>innerHeight*.9); };
const pide=()=>{ if(!pend) pend=requestAnimationFrame(mira); }; addEventListener('scroll',pide,{passive:true}); addEventListener('resize',()=>{ midep(); pide(); });
const todo=()=>{ midep(); window.suave.medir(); mira(); }; todo(); addEventListener('load',todo); document.fonts.ready.then(todo); document.getElementById('lang').addEventListener('click',()=>setTimeout(todo,0));
})();
