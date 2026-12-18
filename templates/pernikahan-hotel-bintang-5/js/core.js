/* =====================================================================
   core.js — mesin dunia undangan (Three.js, 2.5D)
   Diadaptasi dari konsep Digital War: sprite pixel billboard 8 arah di
   atas dunia low-poly flat-shaded, kamera orbit, prompt E, dialog
   sinematik, audio sintetis. Bedanya: dunia dipecah menjadi SCENE kecil
   yang dibangun saat dimasuki dan dibuang saat ditinggalkan, supaya ringan.
   ===================================================================== */
(function(){
'use strict';
const W=window.W=window.W||{};
const CFG=window.UNDANGAN;
if(typeof THREE==='undefined'){document.body.innerHTML='<p style="padding:24px;font:16px sans-serif;color:#fff">Three.js gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>';return;}

/* ---------------------------------------------------------------- helpers */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const damp=(k,dt)=>1-Math.exp(-k*dt);
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LS={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=hash2(xi,yi),b=hash2(xi+1,yi),c=hash2(xi,yi+1),d=hash2(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y){return vnoise(x,y)*0.6+vnoise(x*2.1+7.3,y*2.1+1.7)*0.28+vnoise(x*4.3+3.1,y*4.3+9.4)*0.12;}
Object.assign(W,{$,clamp,lerp,sstep,damp,rnd,pick,sleep,LS,mulberry32,hash2,vnoise,fbm,CFG});
/* keluarga font untuk tulisan di kanvas (papan, label, foto); sama dengan CSS (index.html -> window.__FONT, config.js -> tema.font) */
W.FONT=window.__FONT||'Poppins';W.FF='"'+W.FONT+'","Segoe UI",system-ui,sans-serif';

/* ----------------------------------------------------- data acara & teks */
const BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HARI=['Ahad','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
function evDate(ev){return new Date(ev.tanggal+'T'+ev.mulai+':00'+CFG.zona.offset);}
function evEnd(ev){return new Date(ev.tanggal+'T'+(ev.selesai||ev.mulai)+':00'+CFG.zona.offset);}
function fmtTgl(ev){const [y,m,d]=ev.tanggal.split('-').map(Number);const dt=new Date(Date.UTC(y,m-1,d));return HARI[dt.getUTCDay()]+', '+d+' '+BULAN[m-1]+' '+y;}
function fmtJam(ev){const a=ev.mulai.replace(':','.'),b=ev.selesai?ev.selesai.replace(':','.'):'';return a+(b?' – '+b:'')+' '+CFG.zona.label;}
const MAIN=CFG.acara.find(a=>a.utama)||CFG.acara[CFG.acara.length-1];
W.EV={main:MAIN,date:evDate(MAIN),end:evEnd(MAIN),fmtTgl,fmtJam,evDate,evEnd,BULAN,HARI};
W.guest='Tamu Undangan';
/* nama orang tua mempelai: dari config pria.ayah / pria.ibu / wanita.ayah / wanita.ibu; bila kosong, diambil dari teks ortu
   ("Putra dari Bapak H. Abdullah & Ibu Hj. Fatimah" -> ayah "H. Abdullah", ibu "Hj. Fatimah"). Kosong semua = ''. */
W.parentName=function(sisi,peran){
  const c=CFG[sisi]||{},v=String(c[peran]||'').trim();if(v)return v;
  const o=String(c.ortu||''),m=o.match(peran==='ayah'?/Bapak\s+(.+?)(?:\s*(?:&|dan)\s*Ibu\b|$)/i:/Ibu\s+(.+?)\s*$/i);
  return m?m[1].trim():'';
};
W.parentLabel=function(sisi,peran){const n=W.parentName(sisi,peran);return (peran==='ayah'?'Bapak ':'Ibu ')+(n||'('+CFG[sisi].panggilan+')');};
W.tpl=function(s){
  const ev=MAIN;
  return String(s).replace(/\{(\w+)\}/g,(m,k)=>({
    tamu:W.guest,pria:CFG.pria.panggilan,wanita:CFG.wanita.panggilan,pria_depan:CFG.pria.nama.split(' ')[0],wanita_depan:CFG.wanita.nama.split(' ')[0],
    pria_lengkap:CFG.pria.nama,wanita_lengkap:CFG.wanita.nama,
    ayah_pria:W.parentName('pria','ayah'),ibu_pria:W.parentName('pria','ibu'),ayah_wanita:W.parentName('wanita','ayah'),ibu_wanita:W.parentName('wanita','ibu'),
    tanggal:fmtTgl(ev),jam:fmtJam(ev),tempat:ev.tempat,alamat:ev.alamat
  }[k]??m));
};
const eventHour=(()=>{const [h,m]=MAIN.mulai.split(':').map(Number);return h+m/60;})();
W.eventHour=eventHour;

/* ---------------------------------------------------------- kualitas grafis */
const coarse=matchMedia('(pointer:coarse)').matches;
let QUAL=LS.get('uw_q')||(coarse?'lo':'hi');
W.quality=()=>QUAL;

/* ---------------------------------------------------------------- renderer */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:QUAL==='hi',powerPreference:'high-performance'});
let resScale=Math.min(1,Math.max(0.5,parseFloat(LS.get('uw_rs'))||1));   /* skala resolusi dinamis: turun otomatis bila HP tersendat */
function applyPixelRatio(){renderer.setPixelRatio((QUAL==='hi'?Math.min(window.devicePixelRatio||1,2):1)*resScale);}
applyPixelRatio();
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe9f4,40,150);
const camera=new THREE.PerspectiveCamera(50,1,0.35,400);   /* near jauh = presisi depth buffer lebih baik (anti z-fighting, terutama GPU HP 16-bit) */
const hemi=new THREE.HemisphereLight(0xdff1ff,0x7a9a62,0.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d0,0.6);sun.position.set(-40,70,30);scene.add(sun);
const mat=(color,extra)=>new THREE.MeshPhongMaterial(Object.assign({color,flatShading:true,shininess:0,specular:0x000000},extra||{}));
Object.assign(W,{renderer,scene,camera,mat,THREE});
function resize(){
  const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
  cam.baseFov=w/h<1.3?Math.min(76,50+(1.3-w/h)*32):50;camera.fov=cam.baseFov;camera.updateProjectionMatrix();
}

/* ------------------------------------------------------- tekstur bersama */
function radialTex(stops,size){size=size||64;const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');const g=x.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,size,size);const t=new THREE.CanvasTexture(c);t.userData={keep:1};return t;}
const dotTex=radialTex([[0,'rgba(255,255,255,1)'],[0.5,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']]);
const blobTex=radialTex([[0,'rgba(0,0,0,.5)'],[0.6,'rgba(0,0,0,.28)'],[1,'rgba(0,0,0,0)']]);
W.tex={dot:dotTex,blob:blobTex,radial:radialTex};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);return t;}
W.canvasTex=canvasTex;

/* -------------------------------------------------------------- siang/malam */
const mkK=(h,top,mid,bot,fog,hi,hc,hg,si,sc,nf)=>({h,top:new THREE.Color(top),mid:new THREE.Color(mid),bot:new THREE.Color(bot),fog:new THREE.Color(fog),hi,hc:new THREE.Color(hc),hg:new THREE.Color(hg),si,sc:new THREE.Color(sc),nf});
const KN=['#0a1030','#1a2a5a','#2b3f78','#1c2850',0.62,'#9fb4ff','#2c3652',0.38,'#a8bcff',1];
const KD=['#4f9fe0','#9fd3f0','#cfe9f4','#cfe9f4',0.6,'#dff1ff','#7a9a62',0.5,'#fff0d0',0];
const KEYS=[mkK(0,...KN),mkK(5,...KN),mkK(6.5,'#3b4f8c','#e89a7a','#f7cf9a','#e6b79a',0.58,'#ffd9b8','#7a6a62',0.4,'#ffb27a',0.5),mkK(8.2,...KD),mkK(16,...KD),
  mkK(17.5,'#5c86c8','#f0b68a','#f7d8a0','#efc9a0',0.62,'#ffe3c0','#8a7a5a',0.5,'#ffb870',0.1),mkK(19,'#1e2a5a','#c0607a','#f09a7a','#b87a82',0.42,'#c9a0b8','#4a3a4a',0.2,'#ff9a8a',0.6),mkK(20.5,...KN),mkK(24,...KN)];
const envC={top:new THREE.Color(),mid:new THREE.Color(),bot:new THREE.Color(),fog:new THREE.Color(),hc:new THREE.Color(),hg:new THREE.Color(),sc:new THREE.Color(),hi:0.7,si:0.6,nf:0};
W.envC=envC;
function sampleEnv(h){
  let i=0;while(i<KEYS.length-2&&h>=KEYS[i+1].h)i++;
  const a=KEYS[i],b=KEYS[i+1],t=clamp((h-a.h)/(b.h-a.h),0,1);
  envC.top.copy(a.top).lerp(b.top,t);envC.mid.copy(a.mid).lerp(b.mid,t);envC.bot.copy(a.bot).lerp(b.bot,t);envC.fog.copy(a.fog).lerp(b.fog,t);
  envC.hc.copy(a.hc).lerp(b.hc,t);envC.hg.copy(a.hg).lerp(b.hg,t);envC.sc.copy(a.sc).lerp(b.sc,t);
  envC.hi=lerp(a.hi,b.hi,t);envC.si=lerp(a.si,b.si,t);envC.nf=lerp(a.nf,b.nf,t);
}
const skyCv=document.createElement('canvas');skyCv.width=2;skyCv.height=256;
const skyTex=new THREE.CanvasTexture(skyCv);scene.background=skyTex;
function paintSky(){const x=skyCv.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#'+envC.top.getHexString());g.addColorStop(.5,'#'+envC.mid.getHexString());g.addColorStop(.8,'#'+envC.bot.getHexString());g.addColorStop(1,'#'+envC.bot.getHexString());x.fillStyle=g;x.fillRect(0,0,2,256);skyTex.needsUpdate=true;}
const starPos=new Float32Array(420*3);{const r=mulberry32(77);for(let i=0;i<420;i++){const u=r()*6.283,v=Math.acos(r()*0.95+0.05);starPos[i*3]=Math.sin(v)*Math.cos(u)*250;starPos[i*3+1]=Math.cos(v)*250;starPos[i*3+2]=Math.sin(v)*Math.sin(u)*250;}}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));stars.frustumCulled=false;scene.add(stars);
const sunSp=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:0xfff0b0,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));sunSp.scale.set(70,70,1);scene.add(sunSp);
const moonSp=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:0xdfe8ff,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));moonSp.scale.set(34,34,1);scene.add(moonSp);
/* awan: sprite datar yang bergeser pelan */
const cloudTex=canvasTex(128,64,(x,w,h)=>{x.fillStyle='#fff';[[30,40,22],[56,30,26],[84,38,22],[62,44,24]].forEach(c=>{x.beginPath();x.arc(c[0],c[1],c[2],0,6.283);x.fill();});});
const clouds=[];for(let i=0;i<7;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:0.8,depthWrite:false,fog:false}));const k=rnd(40,80);s.scale.set(k*2,k,1);s.position.set(rnd(-170,170),rnd(60,95),rnd(-170,-40));scene.add(s);clouds.push(s);}
W.env={hour:9,slide:null,run:true};
W.setHour=function(h,slide){if(slide)W.env.slide=h;else{W.env.hour=h;W.env.slide=null;}};
const winDay=new THREE.Color(0xa9dcf5),winNight=new THREE.Color(0xffd27a);
let skyT=0;
function applyEnv(dt){
  const S=W.S;
  sampleEnv(W.env.hour);
  /* scene interior boleh menetapkan cahayanya sendiri (S.light) supaya tidak mengikuti siang-malam di luar */
  if(S&&S.light){const Lg=S.light;if(!Lg._c){Lg._c={hc:new THREE.Color(Lg.hc),hg:new THREE.Color(Lg.hg),sc:new THREE.Color(Lg.sc),fog:new THREE.Color(Lg.fog||'#2a2030')};}
    envC.hc.copy(Lg._c.hc);envC.hg.copy(Lg._c.hg);envC.sc.copy(Lg._c.sc);envC.fog.copy(Lg._c.fog);envC.hi=Lg.hi;envC.si=Lg.si;if(Lg.nf!=null)envC.nf=Lg.nf;}
  skyT-=dt;if(skyT<=0){skyT=0.25;paintSky();}
  const fg=S&&S.fog?S.fog:{near:40,far:150};
  scene.fog.color.copy(envC.fog);scene.fog.near=fg.near;scene.fog.far=fg.far;
  hemi.color.copy(envC.hc);hemi.groundColor.copy(envC.hg);if(S&&S.hemiGround)hemi.groundColor.lerp(S.hemiGround,0.75);const lm=S&&S.lightMul!=null?S.lightMul:1;hemi.intensity=envC.hi*lm;sun.color.copy(envC.sc);sun.intensity=envC.si*lm;
  const a=(W.env.hour-6)/12*Math.PI,sa=Math.sin(a);
  sun.position.set(-Math.cos(a)*60,Math.max(22,sa*70+12),30);
  stars.position.copy(camera.position);stars.material.opacity=QUAL==='lo'?clamp(envC.nf*1.0-0.1,0,0.8):clamp(envC.nf*1.2-0.1,0,1);
  const dx=-Math.cos(a)*0.9,dy=sa,dz=-0.45,l=Math.hypot(dx,dy,dz);
  sunSp.visible=sa>-0.15;sunSp.material.opacity=clamp(sa*4+0.3,0,1)*0.9;sunSp.position.set(camera.position.x+dx/l*240,camera.position.y+dy/l*240,camera.position.z+dz/l*240);
  moonSp.visible=sa<0.15;moonSp.material.opacity=clamp(-sa*3+0.3,0,1);moonSp.position.set(camera.position.x-dx/l*240,camera.position.y-dy/l*240,camera.position.z-dz/l*240+60);
  const cc=lerp(1,0.35,envC.nf);clouds.forEach(c=>{c.material.opacity=0.8*cc;c.position.x+=dt*1.1;if(c.position.x>190)c.position.x=-190;c.position.y=Math.max(c.position.y,50);});
  if(S){S.winMats&&S.winMats.forEach(m=>m.color.copy(winDay).lerp(winNight,envC.nf));
    S.glows&&S.glows.forEach(g=>{g.s.material.opacity=g.base*(0.18+0.82*envC.nf)*(g.flick?(0.85+0.15*Math.sin(W.t*g.flick+g.ph)):1);});
    S.emis&&S.emis.forEach(e=>{e.m.emissiveIntensity=e.base*(0.15+0.85*envC.nf);});
    if(S.gl&&S.glowAl){const L=S.gl,A=S.glowAl;for(let i=0;i<L.length;i++){const g=L[i];A[i]=g.base*(0.18+0.82*envC.nf)*(g.flick?(0.85+0.15*Math.sin(W.t*g.flick+g.ph)):1);}S.glowPts.geometry.attributes.alpha.needsUpdate=true;glowMat.uniforms.scale.value=renderer.domElement.height*0.5/Math.tan(camera.fov*Math.PI/360);}}
}

/* -------------------------------------------------------------- partikel */
const PN=420;
const atlas=canvasTex(256,64,(x)=>{
  const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  x.fillStyle='#fff';x.beginPath();x.moveTo(96,20);x.bezierCurveTo(96,6,76,6,76,22);x.bezierCurveTo(76,36,96,46,96,56);x.bezierCurveTo(96,46,116,36,116,22);x.bezierCurveTo(116,6,96,6,96,20);x.fill();
  x.beginPath();x.ellipse(160,32,13,22,0.7,0,6.283);x.fill();x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.ellipse(157,28,5,12,0.7,0,6.283);x.fill();
  x.fillStyle='#fff';x.beginPath();x.moveTo(224,6);x.lineTo(230,26);x.lineTo(250,32);x.lineTo(230,38);x.lineTo(224,58);x.lineTo(218,38);x.lineTo(198,32);x.lineTo(218,26);x.closePath();x.fill();
});
atlas.userData={keep:1};
const pGeo=new THREE.BufferGeometry();
const pPos=new Float32Array(PN*3),pSize=new Float32Array(PN),pAlpha=new Float32Array(PN),pCol=new Float32Array(PN*3),pKind=new Float32Array(PN);
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('size',new THREE.BufferAttribute(pSize,1));pGeo.setAttribute('alpha',new THREE.BufferAttribute(pAlpha,1));pGeo.setAttribute('col',new THREE.BufferAttribute(pCol,3));pGeo.setAttribute('kind',new THREE.BufferAttribute(pKind,1));
const pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tex:{value:atlas},scale:{value:600}},
  vertexShader:'attribute float size;attribute float alpha;attribute vec3 col;attribute float kind;varying float vA;varying vec3 vC;varying float vK;uniform float scale;void main(){vA=alpha;vC=col;vK=kind;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*scale/max(0.1,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tex;varying float vA;varying vec3 vC;varying float vK;void main(){if(vA<0.01)discard;vec2 uv=vec2(gl_PointCoord.x*0.25+floor(vK+0.5)*0.25,1.0-gl_PointCoord.y);vec4 t=texture2D(tex,uv);gl_FragColor=vec4(vC*t.rgb,t.a*vA);if(gl_FragColor.a<0.01)discard;}'});
const points=new THREE.Points(pGeo,pMat);points.frustumCulled=false;points.renderOrder=30;scene.add(points);
const P=[];for(let i=0;i<PN;i++)P.push({life:0,max:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,sz:1,grow:0,g:0,a:1,sw:0,ph:0,t:0,k:0,drag:0,r:1,gc:1,b:1});
let pIdx=0;const tmpCol=new THREE.Color();
/* kind: 0 titik lembut, 1 hati, 2 kelopak, 3 kilau */
function emit(kind,x,y,z,vx,vy,vz,life,size,color,o){
  o=o||{};const p=P[pIdx++%PN];p.k=kind;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.life=p.max=life;p.sz=size;p.grow=o.grow||0;p.g=o.g||0;p.a=o.a==null?0.9:o.a;p.sw=o.sw||0;p.ph=Math.random()*6.28;p.t=0;p.drag=o.drag||0;
  tmpCol.set(color);p.r=tmpCol.r;p.gc=tmpCol.g;p.b=tmpCol.b;
}
W.emit=emit;
function updParticles(dt){
  for(let i=0;i<PN;i++){
    const p=P[i];
    if(p.life>0){
      p.life-=dt;p.t+=dt;
      if(p.drag){const k=Math.exp(-p.drag*dt);p.vx*=k;p.vy*=k;p.vz*=k;}
      p.vy-=p.g*dt;p.x+=(p.vx+(p.sw?Math.sin(p.t*2.2+p.ph)*p.sw:0))*dt;p.y+=p.vy*dt;p.z+=(p.vz+(p.sw?Math.cos(p.t*1.8+p.ph)*p.sw*0.7:0))*dt;
      const k=clamp(p.life/p.max,0,1);
      pPos[i*3]=p.x;pPos[i*3+1]=p.y;pPos[i*3+2]=p.z;
      pSize[i]=p.sz*(1+p.grow*(1-k));pAlpha[i]=p.a*Math.min(1,k*3)*Math.min(1,p.t*6);
      pCol[i*3]=p.r;pCol[i*3+1]=p.gc;pCol[i*3+2]=p.b;pKind[i]=p.k;
    }else pAlpha[i]=0;
  }
  pGeo.attributes.position.needsUpdate=pGeo.attributes.size.needsUpdate=pGeo.attributes.alpha.needsUpdate=pGeo.attributes.col.needsUpdate=pGeo.attributes.kind.needsUpdate=true;
  pMat.uniforms.scale.value=renderer.domElement.height*0.5/Math.tan(camera.fov*Math.PI/360);
}
W.hearts=function(x,y,z){for(let i=0;i<6;i++)emit(1,x+rnd(-.3,.3),y,z+rnd(-.3,.3),rnd(-.5,.5),rnd(1.2,2),rnd(-.5,.5),1.4,rnd(.5,.8),pick(['#ff7a9a','#ff9ab3','#ffb3c6']),{g:-0.3,sw:0.3});};
W.sparkle=function(x,y,z,col,n){for(let i=0;i<(n||8);i++)emit(3,x+rnd(-.4,.4),y+rnd(0,.6),z+rnd(-.4,.4),rnd(-.8,.8),rnd(.3,1.6),rnd(-.8,.8),rnd(.7,1.3),rnd(.35,.7),col||'#ffe9a8',{g:0.6});};
W.confetti=function(x,y,z,n){sfx.pop();const C=['#e8cd82','#d98a9a','#7a9a7e','#fbf6ec','#9db7e0','#f3a8b8'];for(let i=0;i<(n||60);i++){const a=rnd(0,6.283),s=rnd(2,7);emit(i%4===0?3:2,x,y,z,Math.cos(a)*s,rnd(5,11),Math.sin(a)*s,rnd(2.2,4),rnd(.35,.65),pick(C),{g:7,sw:1.2,drag:1.1,a:1});}};
let petalT=0;
function ambientPetals(dt){
  const S=W.S;if(!S||!S.petals||W.cine&&W.cine.hidePetals)return;
  petalT-=dt;if(petalT>0)return;petalT=(QUAL==='lo'?0.32:0.14);
  const a=rnd(0,6.283),r=rnd(4,17);
  emit(2,W.pos.x+Math.cos(a)*r,W.pos.y+rnd(6,11),W.pos.z+Math.sin(a)*r,rnd(-.3,.3),-rnd(.5,.9),rnd(-.3,.3),rnd(9,14),rnd(.28,.42),pick(S.petals),{sw:0.9,a:.85});
}

/* ------------------------------------------------------------------- audio */
let AC=null,master=null,noiseBuf=null,natBus=null,sfxBus=null,voiceBus=null,windG=null,windOut=null,sfxOn=LS.get('uw_sfx')!=='0',natureOn=LS.get('uw_nature')!=='0';
/* volume per kategori (0..1): dialog = suara bicara NPC, sfx = efek, nat = suara alam */
const VOL={voice:volLoad('voice'),sfx:volLoad('sfx'),nat:volLoad('nat')};
function volLoad(k){const v=parseFloat(LS.get('uw_vol_'+k));return isFinite(v)?clamp(v,0,1):1;}
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.6;master.connect(AC.destination);
    noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    natBus=AC.createGain();natBus.gain.value=natureOn?VOL.nat:0;natBus.connect(master);
    sfxBus=AC.createGain();sfxBus.gain.value=VOL.sfx;sfxBus.connect(master);
    voiceBus=AC.createGain();voiceBus.gain.value=VOL.voice;voiceBus.connect(master);
    /* angin: derau berulang yang disaring, volumenya berayun pelan (dua LFO lambat) */
    const ws=AC.createBufferSource();ws.buffer=noiseBuf;ws.loop=true;
    const wf=AC.createBiquadFilter();wf.type='bandpass';wf.frequency.value=520;wf.Q.value=0.45;
    windG=AC.createGain();windG.gain.value=0.045;
    [[0.11,0.022],[0.27,0.012]].forEach(([hz,depth])=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=hz;g.gain.value=depth;o.connect(g);g.connect(windG.gain);o.start();});
    windOut=AC.createGain();windOut.gain.value=(W.S&&W.S.indoor)?0:1;   /* di dalam ruangan (S.indoor): tanpa angin sama sekali */
    ws.connect(wf);wf.connect(windG);windG.connect(windOut);windOut.connect(natBus);ws.start();
  }catch(e){AC=null;}
}
let SV=1,NM=false,VC=false;   /* NM: suara alam (jalur & sakelar sendiri); VC: suara bicara dialog (jalur & volume sendiri) */
function soundOn(){return NM?natureOn:VC?VOL.voice>0.001&&sfxOn:sfxOn;}
function busOut(){return NM?natBus:VC?voiceBus:sfxBus;}
function tone(f0,f1,dur,type,vol,delay,dest){if(!AC||!soundOn()||SV<0.03)return;const j=1+(Math.random()-0.5)*0.05,t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0*j,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1*j),t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol*SV),t+Math.min(0.02,dur*0.3));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(dest||busOut());o.start(t);o.stop(t+dur+0.05);}
function noiseHit(dur,vol,freq,delay,type,q){if(!AC||!soundOn()||SV<0.03)return;const t=AC.currentTime+(delay||0),s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq*(1+(Math.random()-0.5)*0.15);if(q)f.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(Math.max(0.0002,vol*SV),t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(f);f.connect(g);g.connect(busOut());s.start(t,Math.random(),dur+0.05);}
const sfx={
  step(k){
    if(k==='wood'){noiseHit(0.06,0.1,520,0);tone(rnd(95,135),60,0.07,'triangle',0.08);}
    else if(k==='stone'){noiseHit(0.04,0.09,2600,0,'highpass');tone(rnd(180,260),120,0.05,'square',0.03);}
    else if(k==='water'){noiseHit(0.14,0.12,rnd(900,1500),0,'bandpass',1.2);tone(rnd(500,700),rnd(250,350),0.08,'sine',0.04);}
    else if(k==='carpet'){noiseHit(0.05,0.05,700,0);}
    else{noiseHit(0.07,0.08,rnd(650,1050),0);if(Math.random()<0.4)tone(rnd(900,1300),600,0.03,'sine',0.012);}
  },
  jump(){tone(260,560,0.14,'sine',0.12);},
  land(){noiseHit(0.1,0.15,350,0);tone(110,55,0.12,'sine',0.14);},
  click(){tone(rnd(900,1100),700,0.04,'square',0.035);},
  tap(){noiseHit(0.018,0.05,3200,0,'highpass');tone(rnd(820,900),640,0.055,'triangle',0.07);},
  tapMain(){tone(523,784,0.1,'sine',0.1);tone(784,1175,0.14,'sine',0.08,0.065);noiseHit(0.02,0.05,3000,0,'highpass');},
  tapBack(){tone(660,430,0.075,'triangle',0.07);},
  blip(p){tone(p||520,(p||520)*1.1,0.035,'triangle',0.03);},
  pop(){tone(rnd(600,760),rnd(900,1100),0.09,'sine',0.09);tone(1400,1700,0.05,'triangle',0.04,0.05);},
  chime(){[784,988,1318,1568].forEach((f,i)=>tone(f,f,0.5,'sine',0.1,i*0.09));},
  done(){[523,659,784,1047].forEach((f,i)=>tone(f,f,0.4,'triangle',0.1,i*0.1));},
  pet(){tone(700,950,0.12,'sine',0.08);tone(1000,1250,0.14,'sine',0.06,0.09);},
  pickup(){tone(880,1320,0.12,'sine',0.1);tone(1320,1760,0.18,'sine',0.08,0.08);},
  gateOpen(){tone(95,70,0.9,'sawtooth',0.05);tone(100,75,0.9,'square',0.025);noiseHit(0.3,0.1,1600,0,'highpass');tone(70,52,0.4,'sine',0.1,0.85);noiseHit(0.25,0.22,240,0.85);},
  door(){tone(150,95,0.45,'sawtooth',0.045);noiseHit(0.08,0.1,1800,0,'highpass');},
  flash(){noiseHit(0.12,0.3,5000,0,'highpass');tone(2400,300,0.25,'sine',0.05);},
  mbee(){const t0=rnd(300,360);tone(t0,t0*0.82,0.5,'sawtooth',0.05);tone(t0*2,t0*1.6,0.5,'square',0.012);},
  bird(){const b=rnd(2100,3000);pick([()=>{tone(b,b*1.3,0.06,'sine',0.05);tone(b*1.25,b*1.5,0.07,'sine',0.045,0.09);tone(b*1.4,b*1.1,0.09,'sine',0.04,0.19);},()=>{[0,0.1,0.2].forEach((d,i)=>tone(b+i*220,b+i*220+150,0.05,'triangle',0.04,d));}])();},
  cricket(){const f=rnd(4100,4700),n=3+Math.floor(Math.random()*4);for(let i=0;i<n;i++)tone(f,f,0.035,'sine',0.022,i*0.06);},
  dove(){tone(430,400,0.28,'sine',0.05);tone(380,350,0.16,'sine',0.045,0.3);tone(380,330,0.32,'sine',0.045,0.5);},
  warble(){const b=rnd(2400,3400);for(let i=0;i<6;i++)tone(b+rnd(-300,300),b+rnd(-500,500),0.07,'sine',0.035,i*0.075);},
  rustle(){noiseHit(0.9,0.035,rnd(2500,4000),0,'bandpass',0.7);noiseHit(0.5,0.025,5000,0.2,'highpass');},
  wind(){noiseHit(1.8,0.05,rnd(400,700),0,'bandpass',0.6);},
  lap(){noiseHit(0.8,0.05,900,0,'bandpass',0.9);},
  fountain(){noiseHit(0.6,0.04,3000,0,'highpass');},
  trickle(){for(let i=0;i<3;i++){const f=rnd(650,1300);tone(f,f*rnd(1.25,1.6),rnd(0.05,0.09),'sine',0.009,i*rnd(0.05,0.14));}noiseHit(0.5,0.006,700,0,'lowpass');},   /* percikan air yang pelan, untuk ruangan sepi */
  fall(){noiseHit(1.3,0.11,1500,0,'bandpass',0.35);noiseHit(1.3,0.08,420,0,'lowpass',0.5);noiseHit(1.0,0.05,5200,0.1,'highpass');},   /* air terjun: desir panjang bertumpuk (diputar tiap ~1 detik) */
  applause(){for(let i=0;i<24;i++)noiseHit(0.05,0.1,rnd(1500,4000),i*0.07+rnd(0,.04),'bandpass',0.8);},
  /* --- dialog: suara "bicara" per huruf (nada khas tiap NPC), sapaan, dan tanda baris selesai --- */
  type(p){const f=p||520;tone(f,f*1.08,0.055,'triangle',0.11);tone(f*1.5,f*1.52,0.04,'square',0.02);},
  greet(p){const f=p||520;tone(f,f*1.25,0.08,'triangle',0.1);tone(f*1.25,f*1.5,0.1,'triangle',0.09,0.08);},
  next(){tone(1180,1000,0.05,'sine',0.04);},
  /* --- antarmuka --- */
  uiOpen(){tone(500,760,0.09,'sine',0.05);noiseHit(0.08,0.03,2500,0,'highpass');},
  paper(){noiseHit(0.12,0.08,3500,0,'highpass');noiseHit(0.1,0.06,2200,0.07,'bandpass',0.6);tone(600,900,0.08,'sine',0.03);},
  notify(){tone(1046,1046,0.12,'sine',0.045);tone(1318,1318,0.16,'sine',0.04,0.07);},
  quest(){tone(659,659,0.14,'triangle',0.08);tone(880,880,0.14,'triangle',0.08,0.11);tone(1318,1318,0.3,'triangle',0.08,0.22);},
  prompt(){tone(1500,1700,0.03,'sine',0.03);},
  ping(){tone(1320,1320,0.09,'sine',0.07);tone(1760,1760,0.14,'sine',0.06,0.08);},
  join(){tone(660,880,0.1,'triangle',0.06);tone(880,1100,0.12,'triangle',0.06,0.09);},
  /* --- gerak & dunia --- */
  whoosh(){noiseHit(0.45,0.07,900,0,'bandpass',0.5);noiseHit(0.3,0.04,3000,0.1,'highpass');},
  sit(){noiseHit(0.1,0.1,300,0);tone(180,100,0.12,'sine',0.1);},
  stand(){tone(140,200,0.1,'sine',0.06);noiseHit(0.07,0.05,500,0);},
  splash(){noiseHit(0.35,0.18,rnd(1400,2200),0,'bandpass',0.8);noiseHit(0.2,0.1,4000,0.05,'highpass');tone(rnd(400,500),180,0.14,'sine',0.06);},
  /* --- suara latar bersumber (lewat W.sfxAt): kincir, ayunan, keramaian, hewan, lonceng angin --- */
  creak(){const f=rnd(180,260);tone(f,f*1.35,0.35,'sawtooth',0.018);tone(f*1.5,f*1.2,0.3,'square',0.008,0.1);},
  murmur(){for(let i=0;i<5;i++){const f=rnd(180,320);tone(f,f*rnd(0.8,1.3),rnd(0.08,0.16),'sawtooth',0.012,i*rnd(0.1,0.18));}noiseHit(0.5,0.015,rnd(500,900),0,'bandpass',0.8);},
  quack(){tone(520,380,0.12,'sawtooth',0.05);tone(500,360,0.12,'sawtooth',0.05,0.17);},
  meow(){tone(520,780,0.18,'triangle',0.06);tone(780,420,0.3,'triangle',0.06,0.17);},
  shutter(){noiseHit(0.03,0.12,4500,0,'highpass');tone(1800,900,0.03,'square',0.03);noiseHit(0.05,0.1,3000,0.07,'highpass');tone(1200,600,0.04,'square',0.025,0.07);},
  clink(){const f=rnd(2200,3200);tone(f,f,0.35,'sine',0.04);tone(f*1.5,f*1.5,0.25,'sine',0.02,0.01);},
  pages(){noiseHit(0.15,0.05,2800,0,'bandpass',0.7);noiseHit(0.1,0.04,3600,0.12,'highpass');},
  windchime(){[1568,1976,2349,1760].forEach((f,i)=>tone(f,f,0.7,'sine',0.03,i*rnd(0.1,0.25)));}
};
/* suara alam: jalur dan sakelarnya sendiri */
function nat(fn){return function(){const p=NM;NM=true;try{return fn.apply(null,arguments);}finally{NM=p;}};}
function voice(fn){return function(){const p=VC;VC=true;try{return fn.apply(null,arguments);}finally{VC=p;}};}
['bird','cricket','wind','lap','fountain','trickle','dove','warble','rustle','mbee','creak','murmur','quack','meow','windchime','shutter','clink','pages'].forEach(k=>{sfx[k]=nat(sfx[k]);});
['type','greet','next'].forEach(k=>{sfx[k]=voice(sfx[k]);});
W.sfx=sfx;
/* langkah makhluk lain (NPC, tamu lain): terdengar pelan hanya bila dekat */
W.stepAt=function(x,z){const S=W.S;W.sfxAt('step',x,z,13,S&&S.floorKind?S.floorKind(x,z):'grass');};
function distVol(d,R){return d>=R?0:Math.pow(1-d/R,2.2);}
W.sfxAt=function(name,x,z,R){if(!AC||!sfx[name])return;const v=distVol(Math.hypot(x-W.pos.x,z-W.pos.z),R||26);if(v<0.04)return;SV=v;const a=Array.prototype.slice.call(arguments,4);try{sfx[name].apply(null,a);}catch(e){}SV=1;};
/* suara alam: angin terus-menerus (lihat initAudio) + kicau burung siang, jangkrik malam, gemerisik daun */
let birdT=2,cricT=1,rustT=6,windT=0,gustT=7;
function natureTick(dt){
  if(!AC||!W.started||!natureOn||AC.state!=='running')return;
  const nf=envC.nf,indoor=!!(W.S&&W.S.indoor);
  if(windOut)windOut.gain.setTargetAtTime(indoor?0:1,AC.currentTime,0.4);
  if(indoor){const A0=W.S.amb;if(A0)for(const a of A0){a.t=(a.t==null?rnd(a.every[0],a.every[1]):a.t)-dt;if(a.t<=0){a.t=rnd(a.every[0],a.every[1]);W.sfxAt(a.name,a.x,a.z,a.R);}}return;}   /* ruangan tertutup: tanpa angin, burung, jangkrik, dan gemerisik; hanya suara sumber milik scene */
  windT-=dt;if(windT<=0){windT=1.5;if(windG)windG.gain.setTargetAtTime(0.05-nf*0.015,AC.currentTime,1.5);}
  birdT-=dt;if(birdT<=0){birdT=rnd(1.4,4.2);const day=1-clamp((nf-0.3)/0.3,0,1);if(Math.random()<day){SV=rnd(0.25,0.7);pick([sfx.bird,sfx.bird,sfx.warble,sfx.dove])();SV=1;}}
  cricT-=dt;if(cricT<=0){cricT=rnd(0.45,1.3);const ng=clamp((nf-0.35)/0.3,0,1);if(Math.random()<ng){SV=rnd(0.3,0.8);sfx.cricket();SV=1;}}
  rustT-=dt;if(rustT<=0){rustT=rnd(6,13);SV=rnd(0.4,0.9);sfx.rustle();SV=1;}
  gustT-=dt;if(gustT<=0){gustT=rnd(9,18);SV=rnd(0.4,0.8);sfx.wind();SV=1;}
  /* sumber suara tetap milik scene: S.amb=[{name,x,z,R,every:[min,maks]}] */
  const A=W.S&&W.S.amb;if(A)for(const a of A){a.t=(a.t==null?rnd(0.5,a.every[1]):a.t)-dt;if(a.t<=0){a.t=rnd(a.every[0],a.every[1]);W.sfxAt(a.name,a.x,a.z,a.R);}}
}
W.setNature=function(on){natureOn=on;LS.set('uw_nature',on?'1':'0');if(natBus)natBus.gain.setTargetAtTime(on?VOL.nat:0,AC.currentTime,0.15);};
W.volumes=()=>({voice:VOL.voice,sfx:VOL.sfx,nat:VOL.nat});
W.setVolume=function(k,v){if(!(k in VOL))return;v=clamp(+v||0,0,1);VOL[k]=v;LS.set('uw_vol_'+k,String(v));const b=k==='nat'?(natureOn?natBus:null):k==='voice'?voiceBus:sfxBus;if(b)b.gain.setTargetAtTime(v,AC.currentTime,0.05);};
W.setSfx=function(on){sfxOn=on;LS.set('uw_sfx',on?'1':'0');};
W.initAudio=initAudio;
W.audioOn=()=>({nature:natureOn,sfx:sfxOn});
W.audioCtx=()=>AC;W.audioDebug=()=>({wind:windOut?+windOut.gain.value.toFixed(3):null,indoor:!!(W.S&&W.S.indoor)});   /* dipakai js/speaker.js */

/* ------------------------------------------------------------ keadaan dunia */
const pos=new THREE.Vector3(0,0,0),vel=new THREE.Vector3();
W.pos=pos;W.vel=vel;W.t=0;
const st={vy:0,grounded:true,coyote:0,jumpBuf:0,jumping:false,faceX:0,faceZ:-1,viewK:0,walkT:0,idleT:0,lastStep:-1,wave:0,sq:{y:1,v:0},hold:false};
const cam={yaw:0,yawT:0,pitch:0.55,pitchT:0.55,dist:13,distT:13,tx:0,ty:0,tz:0,baseFov:50,fov:50,fpK:0};
W.cam=cam;W.st=st;
W.S=null;W.busy=true;W.started=false;W.fps=false;W.fpsPitch=0;W.cine=null;
const SPEED_WALK=5.6,SPEED_RUN=9,GRAV=30,JUMPV=12.5,PR=0.4;
const SWIM_DEPTH=0.85,SWIM_SINK=0.95,SWIM_SPEED=0.6;   /* berenang: air lebih dalam dari SWIM_DEPTH; badan tenggelam SWIM_SINK di bawah permukaan; kecepatan x SWIM_SPEED */
const keys=new Set();
let jumpHeld=false,bobP=0;

/* ------------------------------------------------------- sprite / billboard */
const ROWMAP=[1,3,0,4,2,4,0,3];
function pickView(fx,fz,rgt,fwd,k){
  const fr=fx*rgt.x+fz*rgt.z,ff=fx*fwd.x+fz*fwd.z,phi=Math.atan2(fr,-ff);
  let dk=phi-k*Math.PI/4;dk=Math.atan2(Math.sin(dk),Math.cos(dk));
  if(Math.abs(dk)>Math.PI/8+0.12)k=((Math.round(phi/(Math.PI/4))%8)+8)%8;
  return k;
}
function setFrame(tex,sh,col,row){tex.offset.set(col/sh.cols,1-(row+1)/sh.rows);}
function makeBB(sheet,opts){
  opts=opts||{};
  const tex=sheet.tex.clone();tex.needsUpdate=true;tex.repeat.set(1/sheet.cols,1/sheet.rows);
  const m=new THREE.MeshBasicMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide,transparent:false});
  if(opts.tint)m.color.set(opts.tint);
  const mesh=new THREE.Mesh(sheet.geo,m);mesh.rotation.order='YXZ';mesh.frustumCulled=true;
  return {mesh,tex,mat:m};
}
W.makeBB=makeBB;
/* dipakai multi.js (avatar tamu lain) */
W.scene=scene;W.camera=camera;W.setFrame=setFrame;W.pickView=pickView;W.ROWMAP=ROWMAP;W.extraEnts=[];
/* bayangan bulat: satu InstancedMesh untuk semua makhluk */
const SH_MAX=96;
const shadowMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(0.6,14).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),SH_MAX);
shadowMesh.frustumCulled=false;shadowMesh.count=0;scene.add(shadowMesh);
const dummy=new THREE.Object3D();
W.ents=[];
/* label nama */
function makeLabel(name,sub){
  const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');
  x.textAlign='center';x.textBaseline='middle';
  x.font='700 24px '+W.FF;let fs=24;while(x.measureText(name).width>240&&fs>12){fs--;x.font='700 '+fs+'px '+W.FF;}
  x.lineWidth=6;x.strokeStyle='rgba(36,26,46,.9)';x.strokeText(name,128,sub?24:34);x.fillStyle='#fff';x.fillText(name,128,sub?24:34);
  if(sub){x.font='500 16px '+W.FF;x.lineWidth=4;x.strokeStyle='rgba(36,26,46,.9)';x.strokeText(sub,128,48);x.fillStyle='#e8cd82';x.fillText(sub,128,48);}
  const tex=new THREE.CanvasTexture(cv);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true,fog:false}));sp.scale.set(3.0,0.75,1);sp.renderOrder=20;
  return sp;
}
W.makeLabel=makeLabel;
/* penanda misi (tanda seru emas) */
const markTex=canvasTex(64,64,(x)=>{x.fillStyle='#e8cd82';x.strokeStyle='#5a4210';x.lineWidth=4;x.beginPath();x.moveTo(32,60);x.lineTo(10,26);x.arc(32,22,22,Math.PI,0);x.lineTo(32,60);x.fill();x.stroke();x.fillStyle='#3b2c48';x.fillRect(29,14,6,16);x.beginPath();x.arc(32,38,3.5,0,6.28);x.fill();});
markTex.userData={keep:1};
const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:markTex,depthTest:false,transparent:true,fog:false}));marker.scale.set(0.9,0.9,1);marker.renderOrder=25;marker.visible=false;scene.add(marker);
W.obj={text:'',sub:'',target:null};

/* ---------------------------------------------------------------- pemain */
let playerBB=null,playerEnt=null,playerSheet=null;
W.setLook=function(i){
  i=clamp(i|0,0,W.PLAYER_LOOKS.length-1);W.lookIdx=i;
  playerSheet=W.sprites.human(W.PLAYER_LOOKS[i]);
  if(playerBB){scene.remove(playerBB.mesh);playerBB.tex.dispose();playerBB.mat.dispose();}
  playerBB=makeBB(playerSheet);scene.add(playerBB.mesh);playerBB.mesh.visible=false;
  playerEnt={type:'player',bb:playerBB,sheet:playerSheet,get x(){return pos.x;},get y(){return pos.y;},get z(){return pos.z;},r:1.05};
};

/* --------------------------------------------------------------------- UI */
const UI={};
let toastT=0;
W.toast=function(msg,secs){const t=$('toast');if(toastT<0.8)sfx.notify();t.textContent=msg;t.classList.add('show');toastT=secs||2.4;};
W.setObjective=function(text,sub,target){
  if(text&&text!==W.obj.text&&W.started)sfx.quest();
  W.obj={text:text||'',sub:sub||'',target:target||null};
  const el=$('objPill');if(!text){el.style.display='none';}else{el.style.display='block';el.innerHTML='<b>Misi</b> · '+text+(sub?'<small>'+sub+'</small>':'');}
};
W.setItems=function(list){const el=$('itemPill');if(!list||!list.length){el.style.display='none';return;}el.style.display='block';el.textContent=list.join('  ·  ');};
W.chapterCard=function(n,title,sub){
  $('chN').textContent=n;$('chT').textContent=W.tpl(title);$('chS').textContent=W.tpl(sub||'');$('chap').classList.add('show');
  clearTimeout(W._chT);W._chT=setTimeout(()=>$('chap').classList.remove('show'),3400);
};
W.setChapterPill=function(t){$('chapPill').textContent=t;};
const ICO={
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10M7 14h6"/>',
  spk:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',spkoff:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  fs:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  jump:'<path d="M6 12l6-6 6 6M6 19l6-6 6 6"/>',
  dots:'<path d="M6 12h.01M12 12h.01M18 12h.01"/>',
  wire:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke-dasharray="2 2.2"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.4 6.5C3.7 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'
};
function svg(n){return '<svg viewBox="0 0 24 24">'+(ICO[n]||'')+'</svg>';}
document.querySelectorAll('[data-ico]').forEach(el=>{el.innerHTML=svg(el.dataset.ico);});

/* --- dialog --- */
const D={state:'idle',full:'',chars:0,acc:0,res:null,rej:null,choiceRes:null,pitch:520};
const ABORT={abort:true};
W.dialogOpen=()=>D.state!=='idle';
function boxOpen(name,sub){
  document.body.classList.add('talking');$('cineName').innerHTML='';
  const n=document.createElement('span');n.textContent=name||'';$('cineName').appendChild(n);
  if(sub){const s=document.createElement('small');s.textContent=sub;$('cineName').appendChild(s);}
}
W.say=function(name,text,sub){
  return new Promise((res,rej)=>{
    boxOpen(name,sub);document.body.classList.remove('choosing');$('choices').classList.remove('show');
    D.full=W.tpl(text);D.chars=0;D.acc=0;D.state='typing';D.res=res;D.rej=rej;$('cineTxt').textContent='';
    $('cineHint').textContent='Ketuk untuk lanjut';
  });
};
W.choose=function(opts,name){
  return new Promise((res,rej)=>{
    D.rej=rej;D.choiceRes=res;D.state='choose';
    const box=$('choices');box.innerHTML='';
    opts.forEach((t,i)=>{const b=document.createElement('button');b.innerHTML='<b>'+(i+1)+'</b>';b.appendChild(document.createTextNode(W.tpl(t)));b.addEventListener('click',e=>{e.stopPropagation();pickChoice(i);});box.appendChild(b);});
    box.classList.add('show');document.body.classList.add('choosing');sfx.pop();
  });
};
function pickChoice(i){if(D.state!=='choose')return;const r=D.choiceRes;D.choiceRes=null;D.state='idle';$('choices').classList.remove('show');document.body.classList.remove('choosing');sfx.click();r(i);}
function advance(){
  if(D.state==='typing'){D.chars=D.full.length;$('cineTxt').textContent=D.full;D.state='wait';}
  else if(D.state==='wait'){const r=D.res;D.res=null;D.state='idle';sfx.click();r&&r();}
}
function abortDialog(){
  if(D.state==='idle')return;const rj=D.rej;D.state='idle';D.res=D.rej=D.choiceRes=null;$('choices').classList.remove('show');document.body.classList.remove('choosing');if(rj)rj(ABORT);
}
function updDialog(dt){
  if(D.state!=='typing')return;
  D.acc+=dt*46;const add=Math.floor(D.acc);
  if(add>0){D.acc-=add;const before=D.chars;D.chars=Math.min(D.full.length,D.chars+add);$('cineTxt').textContent=D.full.slice(0,D.chars);
    if(((before/2)|0)!==((D.chars/2)|0)&&/[^\s.,!?;:\-…]/.test(D.full[D.chars-1]||' '))sfx.type(D.pitch+((D.chars*37)%90));
    if(D.chars>=D.full.length){D.state='wait';sfx.next();}}
}
let camEase=0;   /* detik tersisa: kamera bergerak lebih lambat/halus (setelah dialog selesai) */
/* bidikan dialog SELALU close-up orang pertama (menatap lawan bicara). Di FPS sprite-mu disembunyikan hanya di layarmu sendiri;
   pemain lain tetap melihat karaktermu (posisi dikirim terlepas dari mode kamera). */
function faceNpc(npc){   /* kamera orang pertama menatap lawan bicara (yaw + pitch ke arah kepala NPC) */
  const ax=npc.x-W.pos.x,az=npc.z-W.pos.z,dl=Math.hypot(ax,az)||1;
  cam.yawT=Math.atan2(-ax/dl,-az/dl);W.fpsPitch=Math.max(-0.35,Math.min(0.35,Math.atan2((npc.y||0)+1.45-(W.pos.y+1.6),dl)));
}
/* kamera dialog samping: kamu DAN lawan bicara sama-sama terlihat */
function dialogCam(npc){
  const dx=npc.x-W.pos.x,dz=npc.z-W.pos.z,s=Math.hypot(dx,dz)||1;
  const px=-dz/s,pz=dx/s,sg=(px*Math.sin(cam.yaw)+pz*Math.cos(cam.yaw))>=0?1:-1;   /* sisi yang paling dekat dengan arah kamera sekarang */
  cam.yawT=Math.atan2(px*sg,pz*sg);
  cam.distT=clamp(5.5+s*1.15,6.6,10);cam.pitchT=0.2;
  W.camFocus={x:(W.pos.x+npc.x)/2,z:(W.pos.z+npc.z)/2,lift:0.7};   /* lift: bingkai agak naik supaya tidak tertutup kotak dialog */
  st.faceX=dx/s;st.faceZ=dz/s;                                    /* kamu menghadap lawan bicara */
}
/* bidikan dialog 'dekat': kamera MAJU meluncur sampai sedikit di depan karakter (setinggi mata), menatap kepala lawan bicara.
   Karakter jadi di belakang kamera (tidak terlihat) tanpa pop: sprite memudar halus saat kamera mendekat (lihat playerBB di bawah).
   W.dialogShot='fps' = orang pertama murni (langsung ganti kamera); 'bahu' tidak ada lagi. */
W.dialogShot='dekat';
function dialogCamNear(npc){
  const dx=npc.x-W.pos.x,dz=npc.z-W.pos.z,s=Math.hypot(dx,dz)||1;
  const fd=s*0.85,dist=fd-0.3;                                   /* kamera = posisi pemain + 0.3 ke arah lawan bicara */
  cam.yawT=Math.atan2(-dx/s,-dz/s);
  cam.distT=dist;cam.pitchT=Math.asin(clamp(0.3/dist,0,0.5));    /* tinggi kamera = tinggi mata (1.6) */
  W.camFocus={x:W.pos.x+dx/s*fd,z:W.pos.z+dz/s*fd,lift:-0.35};   /* lift negatif: bidikan naik ke kepala lawan bicara */
  st.faceX=dx/s;st.faceZ=dz/s;
}
/* terlalu dekat dengan NPC? mundur beberapa langkah (sambil tetap menghadap NPC) ke jarak ngobrol yang nyaman */
const TALK_DIST=2.6,TALK_DIST_FPS=3.8;   /* close-up FPS butuh jarak lebih jauh agar NPC tidak memenuhi layar */
function stepBackFrom(npc,TD){
  TD=TD||TALK_DIST;const ax=W.pos.x-npc.x,az=W.pos.z-npc.z,d=Math.hypot(ax,az);
  if(d>=TD-0.1)return Promise.resolve();
  const ux=d>0.05?ax/d:Math.sin(cam.yaw),uz=d>0.05?az/d:Math.cos(cam.yaw);   /* menjauh dari NPC */
  const tx=npc.x+ux*TD,tz=npc.z+uz*TD;
  if(groundAt(tx,tz)-W.pos.y>0.5)return Promise.resolve();   /* di belakang ada tanjakan/dinding: jangan dipaksa */
  return new Promise(res=>{
    let done=false;
    const fin=()=>{if(done)return;done=true;if(W.cineMove===cm)W.cineMove=null;res();};
    const cm={x:tx,z:tz,stop:0.12,speed:3.4,res:fin,keepFace:true};   /* mundur sambil tetap menghadap NPC */
    W.cineMove=cm;
    setTimeout(fin,1200);   /* terhalang rintangan: lanjut saja, jangan macet */
  });
}
/* jalankan skrip dialog (async). Mengembalikan ketika selesai/dilewati. */
W.script=async function(fn,npc){
  if(W.scripting)return;W.scripting=true;
  const prevFps=W.fps,prevYaw=cam.yawT,prevPitch=W.fpsPitch,prevDist=cam.distT,prevPitchT=cam.pitchT;
  const fpsShot=!!npc&&W.dialogShot==='fps';
  const shot=()=>{if(fpsShot){W.fps=true;faceNpc(npc);}else{W.fps=false;(W.dialogShot==='dekat'?dialogCamNear:dialogCam)(npc);}};
  if(npc){npc.talking=true;npc.fx=W.pos.x-npc.x;npc.fz=W.pos.z-npc.z;const l=Math.hypot(npc.fx,npc.fz)||1;npc.fx/=l;npc.fz/=l;D.pitch=npc.pitch||520;
    shot();}
  document.body.classList.add('talking');
  try{
    if(npc){await stepBackFrom(npc,fpsShot?TALK_DIST_FPS:(W.dialogShot==='dekat'?3.6:TALK_DIST));shot();sfx.greet(D.pitch);}
    await fn();
  }catch(e){if(e!==ABORT)console.error(e);}
  finally{
    abortDialog();W.scripting=false;W.fps=prevFps;camEase=1.1;
    if(npc){npc.talking=false;W.camFocus=null;cam.distT=prevDist;cam.pitchT=prevPitchT;
      if(!prevFps){cam.yawT=prevYaw;W.fpsPitch=prevPitch;}
      else{const ax=npc.x-W.pos.x,az=npc.z-W.pos.z,dl=Math.hypot(ax,az)||1;cam.yawT=Math.atan2(-ax/dl,-az/dl);if(!W.cine)W.fpsPitch=prevPitch;}}   /* di tenda (selalu orang pertama): tetap menatap lawan bicara */
    document.body.classList.remove('talking');
    if(W.onScriptEnd)W.onScriptEnd();
  }
};
$('cineBox').addEventListener('pointerdown',e=>{e.stopPropagation();});
$('cineBox').addEventListener('click',e=>{e.stopPropagation();advance();});
$('cineSkip').addEventListener('click',e=>{e.stopPropagation();if(W.noSkip)return;if(W.cine&&W.cine.skip)W.cine.skip();else abortDialog();});
$('cineSkip').addEventListener('pointerdown',e=>e.stopPropagation());
W.advance=advance;W.abortDialog=abortDialog;

/* --- modal --- */
W.modalOpen=null;
/* penanda scroll tipis: muncul saat menggulir, hilang sendiri ~1 detik setelah berhenti */
const sbar=document.createElement('div');sbar.id='sbar';document.body.appendChild(sbar);
let sbarT=0;
const SB_SEL='.mcard,#start,#gbList,#avs,#menuList';
function sbarShow(el,keep){
  const sh=el.scrollHeight,ch=el.clientHeight;
  if(sh<=ch+2){sbar.style.opacity='0';return;}
  const r=el.getBoundingClientRect(),pad=16,trk=Math.max(10,r.height-pad*2),th=Math.max(26,trk*ch/sh),top=r.top+pad+(trk-th)*(el.scrollTop/(sh-ch));
  sbar.style.left=(r.right-8)+'px';sbar.style.top=top+'px';sbar.style.height=th+'px';sbar.style.opacity='1';
  clearTimeout(sbarT);sbarT=setTimeout(()=>{sbar.style.opacity='0';},keep||900);
}
document.addEventListener('scroll',e=>{const el=e.target;if(el&&el.matches&&el.matches(SB_SEL))sbarShow(el);},true);
document.addEventListener('click',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('modal')&&t.classList.contains('show'))closeModals();});   /* ketuk area gelap di luar kartu = tutup */
W.openModal=function(id){closeModals(true);sfx[id==='mCard'?'paper':'uiOpen']();$(id).classList.add('show');W.modalOpen=id;keys.clear();
  const card=$(id).querySelector('.mcard');if(card)setTimeout(()=>{if(W.modalOpen===id)sbarShow(card,1400);},420);};   /* kilas sekali: tanda bahwa isi bisa digulir */
function closeModals(silent){document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'));const was=W.modalOpen;W.modalOpen=null;if(!silent&&was&&W.onModalClose)W.onModalClose(was);}
W.closeModals=closeModals;
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModals()));
document.querySelectorAll('.modal').forEach(m=>{m.addEventListener('pointerdown',e=>{e.stopPropagation();});m.addEventListener('click',e=>{if(e.target===m&&m.id!=='mCard')closeModals();});});
['bMenu','bCard','bSnd','bFs','bPhys','bUI','bTop','bHud','btnAct','btnJump'].forEach(id=>$(id).addEventListener('pointerdown',e=>e.stopPropagation()));
$('mini').addEventListener('pointerdown',e=>e.stopPropagation());
$('prompt').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(W.started)interact();});

/* ------------------------------------------------------------ pemuat scene */
W.scenes={};
const SCENE_MAX_ENTS=SH_MAX-4;
function newScene(id){
  return {id,g:new THREE.Group(),circles:[],obbs:[],interacts:[],npcs:[],mobs:[],ups:[],exits:[],glows:[],emis:[],winMats:[],petals:null,
    H:()=>0,floorKind:()=>'grass',bounds:{r:60},fog:{near:40,far:150},mini:null,camClamp:null,t:0,own:[]};
}
function disposeObj(o){
  o.traverse(n=>{
    if(n.geometry&&!(n.geometry.userData&&n.geometry.userData.keep))n.geometry.dispose();
    const ms=n.material?(Array.isArray(n.material)?n.material:[n.material]):[];
    ms.forEach(m=>{if(m===glowMat)return;if(m.map&&!(m.map.userData&&m.map.userData.keep))m.map.dispose();m.dispose();});
  });
}
function disposeScene(S){
  physClear();
  scene.remove(S.g);disposeObj(S.g);
  S.ents.forEach(e=>{
    scene.remove(e.mesh);if(e.label)scene.remove(e.label);
    if(e.bb){e.bb.tex.dispose();e.bb.mat.dispose();}
    if(e.label){e.label.material.map.dispose();e.label.material.dispose();}
  });
  W.ents.length=0;
  P.forEach(p=>{p.life=0;});
  marker.visible=false;
}
function stepKindAt(){const S=W.S;return S&&S.floorKind?S.floorKind(pos.x,pos.z):'grass';}

W.loadScene=async function(id,spawn,opts){
  opts=opts||{};
  W.busy=true;$('fade').classList.add('on');$('ldTxt').textContent=opts.loadText||'Memuat…';
  await sleep(opts.first?0:600);
  if(W.S)sfx.whoosh();
  if(W.seat){W.seat=null;st.sitK=0;if(W.onSeat)W.onSeat(null);}
  if(W.S)disposeScene(W.S);
  const def=W.scenes[id];if(!def)throw new Error('scene '+id);
  const S=newScene(id);S.def=def;S.ents=[];W.S=S;
  def.build(S,W);
  W.settleEntities(S);
  W.finishScene(S);
  scene.add(S.g);
  if(PHYS.on)physBuild(S);   /* garis fisika tetap menyala saat pindah scene */
  try{renderer.compile(scene,camera);}catch(e){}   /* siapkan shader di balik layar fade supaya tidak tersendat saat pertama tampil */
  const sp=spawn||def.spawn||{x:0,z:0,yaw:0};
  pos.set(sp.x,S.H(sp.x,sp.z),sp.z);vel.set(0,0,0);st.vy=0;st.grounded=true;st.swim=false;st.exitT=0;
  cam.yaw=cam.yawT=sp.yaw||0;cam.tx=pos.x;cam.tz=pos.z;cam.ty=pos.y;cam.distT=cam.dist=def.camDist||13;cam.pitchT=cam.pitch=def.camPitch||0.55;
  st.faceX=-Math.sin(cam.yaw);st.faceZ=-Math.cos(cam.yaw);
  if(def.hourAt!=null){if(opts.first)W.setHour(def.hourAt);else W.setHour(def.hourAt,true);}
  else if(def.hourBefore!=null){const hh=clamp(W.eventHour-def.hourBefore,0,23.9);if(opts.first)W.setHour(hh);else W.setHour(hh,true);}
  W.setChapterPill(def.chapterTitle||'');
  resize();
  if(W.onSceneReady)W.onSceneReady(S,opts);
  await sleep(opts.first?30:250);
  $('fade').classList.remove('on');if(!opts.first)sfx.whoosh();
  if(def.card&&!opts.noCard)W.chapterCard(def.card[0],def.card[1],def.card[2]);
  W.busy=false;
};

/* -------------------------------------------------------------- bangun util */
W.box=function(parent,w,h,d,m,x,y,z){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);parent.add(b);return b;};
W.terrain=function(S,o){
  const g=new THREE.PlaneGeometry(o.size,o.size,o.seg,o.seg);g.rotateX(-Math.PI/2);
  const p=g.attributes.position,cols=new Float32Array(p.count*3),c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=S.H(x,z);p.setY(i,h);o.color(x,z,h,c);cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b;}
  g.setAttribute('color',new THREE.BufferAttribute(cols,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:0,specular:0}));S.g.add(m);return m;
};
const tmpDummy=new THREE.Object3D(),tmpC=new THREE.Color();
W.inst=function(S,geo,material,arr,setter){
  if(!arr.length)return null;
  const im=new THREE.InstancedMesh(geo,material,arr.length);
  arr.forEach((it,i)=>{tmpDummy.position.set(0,0,0);tmpDummy.rotation.set(0,0,0);tmpDummy.scale.set(1,1,1);setter(it,tmpDummy,im,i,tmpC);tmpDummy.updateMatrix();im.setMatrixAt(i,tmpDummy.matrix);});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;S.g.add(im);return im;
};
W.glow=function(S,x,y,z,color,size,o){
  o=o||{};
  if(o.sprite){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,fog:false}));
    s.scale.set(size,size,1);s.position.set(x,y,z);S.g.add(s);S.glows.push({s,base:o.base==null?0.8:o.base,flick:o.flick||0,ph:Math.random()*6});return s;}
  (S.gl=S.gl||[]).push({x,y,z,col:new THREE.Color(color),size,base:o.base==null?0.8:o.base,flick:o.flick||0,ph:Math.random()*6});return null;
};
/* ---- optimasi akhir scene: gabungkan mesh statis per material, cahaya jadi satu Points ---- */
const glowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tex:{value:dotTex},scale:{value:600}},
  vertexShader:'attribute float size;attribute float alpha;attribute vec3 col;varying float vA;varying vec3 vC;uniform float scale;void main(){vA=alpha;vC=col;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(size*scale/max(0.1,-mv.z),160.0);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tex;varying float vA;varying vec3 vC;void main(){vec4 t=texture2D(tex,gl_PointCoord);gl_FragColor=vec4(vC*t.a*vA,t.a*vA);}'});
function isDyn(o){for(let p=o;p;p=p.parent){if(p.userData&&p.userData.dyn)return true;}return false;}
function matKey(m){return [m.type,m.color?m.color.getHex():0,m.emissive?m.emissive.getHex():0,m.side,m.map?m.map.uuid:'',m.fog,m.opacity,m.shininess,m.flatShading,m.polygonOffset?m.polygonOffsetFactor:0].join('|');}
W.finishScene=function(S){
  S.g.updateMatrixWorld(true);
  const buckets=new Map(),kill=[];
  S.g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isSprite||isDyn(o))return;
    const m=o.material,g=o.geometry;
    if(Array.isArray(m)||m.transparent||m.vertexColors||!g.attributes.normal||!g.attributes.uv||m.alphaTest>0)return;
    const k=matKey(m);let b=buckets.get(k);if(!b){b={mat:m,items:[]};buckets.set(k,b);}b.items.push(o);
  });
  buckets.forEach(b=>{
    if(b.items.length<2)return;
    const P=[],N=[],U=[];
    b.items.forEach(o=>{
      let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);
      P.push(g.attributes.position.array);N.push(g.attributes.normal.array);U.push(g.attributes.uv.array);g.dispose();kill.push(o);
    });
    const cat=(arrs)=>{let n=0;arrs.forEach(a=>n+=a.length);const out=new Float32Array(n);let i=0;arrs.forEach(a=>{out.set(a,i);i+=a.length;});return out;};
    const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(cat(P),3));mg.setAttribute('normal',new THREE.BufferAttribute(cat(N),3));mg.setAttribute('uv',new THREE.BufferAttribute(cat(U),2));
    const mesh=new THREE.Mesh(mg,b.mat);mesh.frustumCulled=false;mesh.userData.merged=true;S.g.add(mesh);
  });
  kill.forEach(o=>{if(o.parent)o.parent.remove(o);o.geometry.dispose();});
  const L=S.gl||[];
  if(L.length){
    const n=L.length,pos=new Float32Array(n*3),sz=new Float32Array(n),al=new Float32Array(n),col=new Float32Array(n*3);
    L.forEach((g,i)=>{pos[i*3]=g.x;pos[i*3+1]=g.y;pos[i*3+2]=g.z;sz[i]=g.size;col[i*3]=g.col.r;col[i*3+1]=g.col.g;col[i*3+2]=g.col.b;});
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('size',new THREE.BufferAttribute(sz,1));geo.setAttribute('alpha',new THREE.BufferAttribute(al,1));geo.setAttribute('col',new THREE.BufferAttribute(col,3));
    const pts=new THREE.Points(geo,glowMat);pts.frustumCulled=false;pts.renderOrder=12;pts.userData.keepMat=true;S.g.add(pts);S.glowPts=pts;S.glowAl=al;
  }
  exitArrows(S);
};
/* penanda pintu pindah scene: cincin tipis berdenyut + panah kecil transparan melayang (tanpa chevron penunjuk arah).
   Hanya tampil selama pintunya bisa dipakai; menyentuh area itu memindahkan ke scene berikutnya. */
function exitArrows(S){
  const shape=new THREE.Shape();[[-1.1,-0.25],[0,0.65],[1.1,-0.25],[1.1,-0.75],[0,0.15],[-1.1,-0.75]].forEach((p,i)=>i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]));
  const chevG=new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
  /* panah = SATU permukaan putar (ujung kerucut di bawah, batang di atas) supaya tidak ada bagian silinder/kerucut yang saling menumpuk saat transparan */
  const arrowG=new THREE.LatheGeometry([[0,0],[0.62,0.95],[0.2,0.95],[0.2,1.8],[0,1.8]].map(q=>new THREE.Vector2(q[0],q[1])),8);
  const AS=W.arrowStyle||{col:0x6fc3ff,out:0xe6f6ff,alpha:0.2,lock:0xf08a78,lockOut:0xffe2dc},items=[];   /* biru transparan = bisa dipakai; salmon + gembok = masih terkunci */
  S.exits.forEach(e=>{
    if(e.arrow===false)return;
    const back=!!e.back,dir=e.dir!=null?e.dir:(e.z<0?-1:1),r=e.r||2.8,sc=r/2.8*(back?0.85:1),col=AS.col;
    const g=new THREE.Group();g.userData.dyn=true;g.position.set(e.x,S.H(e.x,e.z),e.z);S.g.add(g);
    const tm=()=>new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12});
    const ring=new THREE.Mesh(new THREE.RingGeometry(r*0.8,r*0.92,40).rotateX(-Math.PI/2),tm());ring.position.y=0.13;g.add(ring);
    const chev=[];   /* chevron penunjuk arah dihapus: cukup cincin + panah */
    const am=new THREE.MeshBasicMaterial({color:col,fog:false,transparent:true,opacity:AS.alpha,depthWrite:false}),om=new THREE.MeshBasicMaterial({color:AS.out,fog:false,side:THREE.BackSide,transparent:true,opacity:AS.alpha*0.6,depthWrite:false});
    const arrow=new THREE.Group();arrow.add(new THREE.Mesh(arrowG,am));{const o=new THREE.Mesh(arrowG,om);o.scale.setScalar(1.15);o.position.y=0.9-1.15*0.9;arrow.add(o);}arrow.scale.setScalar(0.65*sc);g.add(arrow);
    /* ikon gembok: tampil menggantikan panah selama pintu terkunci (e.locked) */
    const lm=new THREE.MeshBasicMaterial({color:AS.lock,fog:false,transparent:true,opacity:0.85,depthWrite:false}),lockG=new THREE.Group();
    const lb=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.8,0.34),lm);lb.position.y=-0.1;lockG.add(lb);
    const ls=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.09,8,14,Math.PI),lm);ls.position.y=0.3;lockG.add(ls);
    const lo=new THREE.Mesh(new THREE.BoxGeometry(1.0,0.8,0.34),new THREE.MeshBasicMaterial({color:AS.lockOut,fog:false,side:THREE.BackSide,transparent:true,opacity:0.6,depthWrite:false}));lo.scale.set(1.2,1.2,1.4);lo.position.y=-0.1;lockG.add(lo);
    lockG.scale.setScalar(1.7*sc);lockG.visible=false;g.add(lockG);
    items.push({e,g,ring,chev,arrow,lockG,am,om,state:'',ph:Math.random()*6});
  });
  if(!items.length)return;
  S.ups.push((dt,S0)=>{const t=S0.t;items.forEach(it=>{
    const on=!it.e.enabled||it.e.enabled(),lk=!on&&!!it.e.locked&&it.e.locked();it.g.visible=on||lk;if(!on&&!lk)return;
    const stt=lk?'lock':'open';
    if(it.state!==stt){it.state=stt;const c=lk?AS.lock:AS.col;it.ring.material.color.setHex(c);it.chev.forEach(m=>m.material.color.setHex(c));it.arrow.visible=!lk;it.lockG.visible=lk;}
    it.ring.material.opacity=(0.17+0.1*Math.sin(t*3+it.ph))*0.6;it.ring.scale.setScalar(1+0.04*Math.sin(t*3+it.ph));
    it.chev.forEach((m,i)=>{m.material.opacity=lk?0.22:(0.25+0.75*Math.max(0,Math.sin(t*4.2-i*1.0)))*0.55;});
    if(lk){it.lockG.position.y=3.1+Math.sin(t*2.2+it.ph)*0.18;it.lockG.rotation.y=Math.sin(t*4.5)*0.22;}
    else{it.arrow.position.y=1.9+Math.sin(t*2.6+it.ph)*0.18;it.arrow.rotation.y=t*1.2;}
  });});
}
/* collider. h (opsional) = tinggi permukaan atas dari tanah: benda itu bisa DIPIJAK (lompat ke atasnya). Tanpa h = dinding padat. */
W.addCircle=(S,x,z,r,h)=>{const c={x,z,r};if(h>0)c.top=(S.H?S.H(x,z):0)+h;S.circles.push(c);return c;};
W.addOBB=function(S,cx,cz,hx,hz,rot,enabled,h){const o={cx,cz,hx,hz,c:Math.cos(rot||0),s:Math.sin(rot||0),enabled:enabled!==false};if(h>0)o.top=(S.H?S.H(cx,cz):0)+h;S.obbs.push(o);return o;};
W.addInteract=function(S,o){S.interacts.push(o);return o;};
/* penghalang khusus makhluk (mis. papan dermaga di atas kolam: pemain boleh berjalan di atasnya, bebek tidak boleh menembusnya) */
W.addMobOBB=function(S,cx,cz,hx,hz,rot){const o={cx,cz,hx,hz,c:Math.cos(rot||0),s:Math.sin(rot||0),enabled:true,mobOnly:true};(S.mobObbs||(S.mobObbs=[])).push(o);return o;};

/* -------- tabrakan NPC & hewan darat dengan benda padat statis --------
   Pemain bisa melompat ke atas benda berpijakan; NPC dan hewan tidak, jadi bagi mereka SEMUA benda padat (meja, kursi, pagar, tiang, pohon, batu...)
   adalah dinding. Lingkaran badan (x,z,r) tidak boleh menyentuh lingkaran/kotak collider scene. */
function obbLocal(o,x,z){const dx=x-o.cx,dz=z-o.cz;return[dx*o.c-dz*o.s,dx*o.s+dz*o.c];}
function staticHit(S,x,z,r,mob){
  for(const c of S.circles){if(c.npc)continue;const rr=c.r+r,dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz<rr*rr)return true;}
  for(const o of S.obbs){if(o.enabled===false)continue;const l=obbLocal(o,x,z),qx=clamp(l[0],-o.hx,o.hx),qz=clamp(l[1],-o.hz,o.hz);if((l[0]-qx)*(l[0]-qx)+(l[1]-qz)*(l[1]-qz)<r*r)return true;}
  if(mob&&S.mobObbs)for(const o of S.mobObbs){const l=obbLocal(o,x,z),qx=clamp(l[0],-o.hx,o.hx),qz=clamp(l[1],-o.hz,o.hz);if((l[0]-qx)*(l[0]-qx)+(l[1]-qz)*(l[1]-qz)<r*r)return true;}
  return false;
}
/* ruas lurus (x0,z0)->(x1,z1) bebas dari benda padat? (cuplikan tiap ~0.3 m) */
function segBlocked(S,x0,z0,x1,z1,r,mob){
  const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/0.3));
  for(let i=1;i<=n;i++){const t=i/n;if(staticHit(S,x0+(x1-x0)*t,z0+(z1-z0)*t,r,mob))return true;}
  return false;
}
/* dorong entitas e (punya x,z) keluar dari benda padat dan tetap di dalam batas scene; true bila tergeser */
const _pt={x:0,z:0};
function pushOutStatic(S,e,r,mob){
  let hit=false;
  for(const c of S.circles){if(c.npc)continue;const dx=e.x-c.x,dz=e.z-c.z,rr=c.r+r,d2=dx*dx+dz*dz;if(d2<rr*rr){const d=Math.sqrt(d2)||0.001;e.x=c.x+dx/d*rr;e.z=c.z+dz/d*rr;hit=true;}}
  const obbs=mob&&S.mobObbs?S.obbs.concat(S.mobObbs):S.obbs;
  for(const o of obbs){
    if(o.enabled===false)continue;
    const l=obbLocal(o,e.x,e.z),lx=l[0],lz=l[1],qx=clamp(lx,-o.hx,o.hx),qz=clamp(lz,-o.hz,o.hz),ddx=lx-qx,ddz=lz-qz,d2=ddx*ddx+ddz*ddz;
    if(d2<r*r){let nx,nz;
      if(d2>1e-8){const d=Math.sqrt(d2);nx=qx+ddx/d*r;nz=qz+ddz/d*r;}
      else{const px=o.hx-Math.abs(lx),pz=o.hz-Math.abs(lz);if(px<pz){nx=(lx<0?-1:1)*(o.hx+r);nz=lz;}else{nz=(lz<0?-1:1)*(o.hz+r);nx=lx;}}
      e.x=o.cx+nx*o.c+nz*o.s;e.z=o.cz-nx*o.s+nz*o.c;hit=true;}
  }
  const B=S.bounds;
  if(B.r){const cx=B.cx||0,cz=B.cz||0,dx=e.x-cx,dz=e.z-cz,d=Math.hypot(dx,dz),m=B.r-r;if(d>m){e.x=cx+dx/d*m;e.z=cz+dz/d*m;hit=true;}}
  else{const x=clamp(e.x,B.x0+r,B.x1-r),z=clamp(e.z,B.z0+r,B.z1-r);if(x!==e.x||z!==e.z){e.x=x;e.z=z;hit=true;}}
  return hit;
}
/* setelah scene selesai dibangun: NPC dan hewan darat yang kebetulan lahir di dalam benda padat digeser keluar */
W.settleEntities=function(S){
  S.npcs.forEach(n=>{
    for(let i=0;i<4&&pushOutStatic(S,n,0.5*n.scale);i++);
    n.home.x=n.x;n.home.z=n.z;if(n.circle){n.circle.x=n.x;n.circle.z=n.z;}n.interact.x=n.x;n.interact.z=n.z;n.y=S.H(n.x,n.z);
  });
  S.mobs.forEach(m=>{
    if(m.kind==='duck'){   /* bebek berputar di lintasan lingkaran: geser sudut awal bila jatuh tepat di dermaga */
      const dk=a=>staticHit(S,m.cx+Math.cos(a)*m.home.r,m.cz+Math.sin(a)*m.home.r,MOB_R*m.scale,true);
      for(let i=0;i<80&&dk(m.ang);i++)m.ang+=0.08;
      m.x=m.cx+Math.cos(m.ang)*m.home.r;m.z=m.cz+Math.sin(m.ang)*m.home.r;return;}
    if(!GROUND_MOB[m.kind])return;
    for(let i=0;i<4&&pushOutStatic(S,m,MOB_R*m.scale,true);i++);
    m.y=S.H(m.x,m.z);if(m.interact){m.interact.x=m.x;m.interact.z=m.z;}
  });
};

/* -------------------------------------------------------------------- NPC */
/* karakter: config.js -> karakter[key] = {nama,peran,look,warna,sprite} menimpa bawaan (diatur lewat admin); kosong = bawaan */
function swapNpcSprite(S,n,sheet){
  if(W.S!==S||!S.npcs.includes(n))return;   /* scene sudah berganti: abaikan */
  const old=n.bb,sc=n.mesh.scale.clone();
  scene.remove(n.mesh);const nb=makeBB(sheet);nb.mesh.scale.copy(sc);scene.add(nb.mesh);
  old.tex.dispose();old.mat.dispose();
  n.sheet=sheet;n.bb=nb;n.mesh=nb.mesh;
}
const SPRITE_URL=/^assets\/karakter\/[a-z0-9]{1,24}\.(png|jpe?g|webp)(\?v=\d{1,14})?$/;
W.addNPC=function(S,o){
  const ov=(CFG.karakter&&o.key&&typeof CFG.karakter[o.key]==='object'&&CFG.karakter[o.key])||{};
  const txt=v=>typeof v==='string'&&v.trim()?W.tpl(v.trim()).slice(0,40):null;
  o=Object.assign({},o);if(txt(ov.nama))o.name=txt(ov.nama);if(txt(ov.peran))o.role=txt(ov.peran);
  const base=(typeof ov.look==='string'&&ov.look)?W.sprites.lookSpec(ov.look):(W.LOOKS[o.look]||o.look);
  const sheet=W.sprites.human(W.sprites.compose(base,ov.warna));
  const bb=makeBB(sheet);bb.mesh.scale.setScalar(o.scale||1);scene.add(bb.mesh);
  const n={type:'npc',id:o.id,name:o.name,role:o.role,sheet,bb,mesh:bb.mesh,x:o.x,z:o.z,y:S.H(o.x,o.z),fx:o.fx==null?0:o.fx,fz:o.fz==null?1:o.fz,home:{x:o.x,z:o.z},wander:o.wander||0,
    scale:o.scale||1,onTalk:o.talk,talking:false,wt:Math.random()*4,viewK:0,m:0,r:1.0,pitch:o.pitch||rnd(420,700),wave:!!o.wave,tgt:null,pause:rnd(1,4),still:!!o.still,label:null,labelOn:o.label!==false,pettable:false};
  if(n.labelOn){n.label=makeLabel(o.name,o.role);n.label.visible=false;scene.add(n.label);}
  n.key=o.key;
  S.npcs.push(n);S.ents.push(n);W.ents.push(n);
  S.circles.push(n.circle={x:n.x,z:n.z,r:0.5*(o.scale||1),npc:true});
  if(typeof ov.sprite==='string'&&SPRITE_URL.test(ov.sprite.trim()))W.sprites.fromImage(ov.sprite.trim()).then(sh=>swapNpcSprite(S,n,sh)).catch(()=>{});   /* gambar unggahan: dimuat belakangan, sprite bawaan tampil dulu */
  n.interact={x:n.x,z:n.z,r:2.9,label:()=>'Bicara dengan '+n.name,act:()=>W.talkTo(n),npc:n};
  return n;
};
W.talkTo=function(n){if(n.onTalk&&!W.scripting)W.script(()=>n.onTalk(n),n);};
/* NPC menoleh ke pemain yang mendekat, melambai, dan menyapa sekali; kembali ke arah semula setelah pemain pergi */
let lastGreet=-9;
function greetNPC(n,dp,dt){
  if(n.greetT>0)n.greetT-=dt;
  if(!W.started||n.talking||W.scripting||W.cine||W.busy||W.seat)return;
  if(n.m>0){n.fx0=null;}   /* sedang berjalan: arah ikut jalannya */
  if(dp<6.5){
    if(!n.near){n.near=true;if(n.fx0==null&&!n.m){n.fx0=n.fx;n.fz0=n.fz;}
      if(W.t-lastGreet>1.4){lastGreet=W.t;n.greetT=1.8;W.sfxAt('greet',n.x,n.z,9,n.pitch);}}
    if(!n.m&&n.fx0!=null){const dx=pos.x-n.x,dz=pos.z-n.z,l=Math.hypot(dx,dz)||1,k=damp(6,dt);n.fx+=(dx/l-n.fx)*k;n.fz+=(dz/l-n.fz)*k;const m=Math.hypot(n.fx,n.fz)||1;n.fx/=m;n.fz/=m;}
  }else if(dp>9){
    n.near=false;
    if(n.fx0!=null&&!n.m){const k=damp(4,dt);n.fx+=(n.fx0-n.fx)*k;n.fz+=(n.fz0-n.fz)*k;const m=Math.hypot(n.fx,n.fz)||1;n.fx/=m;n.fz/=m;if(Math.abs(n.fx-n.fx0)+Math.abs(n.fz-n.fz0)<0.02){n.fx=n.fx0;n.fz=n.fz0;n.fx0=null;}}
  }
}
/* NPC yang berkeliaran tidak boleh menempel/menembus meja, kursi, pagar, atau benda padat lain: tolak tujuan (dan jalur lurus ke sana) yang dekat rintangan */
function npcPathBlocked(S,n,x0,z0,x1,z1){
  const r=0.5*n.scale+0.15;
  for(const q of (S.seats||[]))if(Math.hypot(q.x-x1,q.z-z1)<0.95)return true;
  return segBlocked(S,x0,z0,x1,z1,r);
}
function updNPC(n,dt,rgt,fwd){
  const S=W.S;
  if(n.wander&&!n.talking&&!n.still){
    if(n.tgt){
      const dx=n.tgt.x-n.x,dz=n.tgt.z-n.z,d=Math.hypot(dx,dz);
      if(d<0.15){n.tgt=null;n.pause=rnd(2,6);n.m=0;}
      else{
        const sp=1.3*dt,nx=n.x+dx/d*sp,nz=n.z+dz/d*sp;n.fx=dx/d;n.fz=dz/d;
        if(Math.hypot(nx-pos.x,nz-pos.z)<0.5*n.scale+PR+0.1){n.m=0;}   /* pemain menghalangi jalan: berhenti sebentar, jangan menabrak */
        else{
          const ox=n.x,oz=n.z;n.x=nx;n.z=nz;n.m=1;
          if(pushOutStatic(S,n,0.5*n.scale)&&Math.hypot(n.x-nx,n.z-nz)>0.02){n.tgt=null;n.pause=rnd(1,3);n.m=0;n.x=ox;n.z=oz;}   /* membentur benda padat (mis. pintu yang menutup): batal, tetap di tempat */
        }
      }
    }else{n.m=0;n.pause-=dt;if(n.pause<=0){for(let k=0;k<10&&!n.tgt;k++){const a=rnd(0,6.283),r=rnd(0.3,1)*n.wander,tx=n.home.x+Math.cos(a)*r,tz=n.home.z+Math.sin(a)*r;if(!npcPathBlocked(S,n,n.x,n.z,tx,tz))n.tgt={x:tx,z:tz};}if(!n.tgt)n.pause=rnd(1,3);}}
    n.circle.x=n.x;n.circle.z=n.z;
  }else n.m=0;
  n.y=S.H(n.x,n.z);
  n.viewK=pickView(n.fx,n.fz,rgt,fwd,n.viewK);
  let row=ROWMAP[n.viewK],col,flip=n.viewK>4;
  if(n.wave||n.greetT>0||n.talking&&Math.floor(W.t*2.5+n.id)%6===0){row=5;col=Math.floor(W.t*3)%2;flip=false;}
  else if(n.m>0){n.wt+=dt*(2.2+1.3*0.9*3);col=2+(Math.floor(n.wt)%4);const si=Math.floor(n.wt)%4;if(si!==n.ls&&(si===0||si===2)&&W.started)W.stepAt(n.x,n.z);n.ls=si;}
  else col=Math.floor(W.t/0.55+(n.wt|0))%2;
  setFrame(n.bb.tex,n.sheet,col,row);
  n.mesh.position.set(n.x,n.y,n.z);n.mesh.rotation.y=cam.yaw;n.mesh.rotation.x=-cam.pitch*0.55;
  n.mesh.scale.set(flip?-n.scale:n.scale,n.scale,1);
  const dp=Math.hypot(n.x-pos.x,n.z-pos.z);
  greetNPC(n,dp,dt);
  n.mesh.visible=dp<95;
  if(n.label){n.label.visible=dp<13&&!W.cine&&!W.scripting;n.label.position.set(n.x,n.y+(2.45*n.scale),n.z);}
  n.interact.x=n.x;n.interact.z=n.z;
}

/* ------------------------------------------------------------------ mob */
W.addMob=function(S,o){
  const sheet=W.sprites.animal(o.kind,o.variant||0);
  const bb=makeBB(sheet,{tint:o.tint});bb.mesh.scale.setScalar(o.scale||1);scene.add(bb.mesh);
  const m={type:'mob',kind:o.kind,sheet,bb,mesh:bb.mesh,x:o.x,z:o.z,y:o.y!=null?o.y:S.H(o.x,o.z),home:{x:o.hx!=null?o.hx:o.x,z:o.hz!=null?o.hz:o.z,r:o.r||6},
    st:'idle',t:rnd(0,2),fr:0,flip:1,vx:0,vz:0,scale:o.scale||1,sr:(o.shadow==null?0.5:o.shadow)*(o.scale||1),pettable:!!o.pettable,name:o.name||'',petT:0,
    hop:null,ph:Math.random()*6,alt:o.alt||0,sx:0,sz:0,cx:o.cx,cz:o.cz,ang:Math.random()*6.28,dir:Math.random()<0.5?1:-1,water:o.water,onPet:o.onPet,petCount:0,tgt:null,fly:false};
  S.mobs.push(m);S.ents.push(m);W.ents.push(m);
  if(m.pettable){
    m.interact={x:m.x,z:m.z,r:2.2,label:()=>m.kind==='rabbit'?'Elus kelinci':m.kind==='cat'?'Elus kucing':'Elus '+(m.kind==='goat'?'kambing':'hewan'),act:()=>petMob(m)};
  }
  return m;
};
function petMob(m){
  if(m.petT>0)return;
  m.petT=1.4;m.st='pet';W.hearts(m.x,m.y+0.9*m.scale,m.z);
  if(m.kind==='goat')sfx.mbee();else sfx.pet();
  m.petCount++;if(m.onPet)m.onPet(m);
}
function mobGround(m){return W.S.H(m.x,m.z);}
const GROUND_MOB={rabbit:1,cat:1,goat:1,bird:1},MOB_R=0.3;   /* hewan darat: tidak boleh menembus benda padat */
function hopTo(m,tx,tz,dur,h){
  const S=W.S;
  if(segBlocked(S,m.x,m.z,tx,tz,MOB_R*m.scale,true)){   /* lompatan akan menembus meja/pagar/pohon: cari arah lain yang bebas, kalau tidak ada melompat di tempat */
    let ok=false;
    for(let k=0;k<8&&!ok;k++){const a=rnd(0,6.283),d=rnd(0.5,1.3),c=clampHome(m,m.x+Math.cos(a)*d,m.z+Math.sin(a)*d);if(!segBlocked(S,m.x,m.z,c.x,c.z,MOB_R*m.scale,true)){tx=c.x;tz=c.z;ok=true;}}
    if(!ok){tx=m.x;tz=m.z;}
  }
  m.hop={sx:m.x,sz:m.z,tx,tz,t:0,dur:dur||0.4,h:h==null?0.55:h};m.flip=((tx-m.x)*camRight.x+(tz-m.z)*camRight.z)>=0?1:-1;}
const camRight={x:1,z:0},camFwd={x:0,z:-1};
const MOB={
  rabbit(m,dt){
    const pd=Math.hypot(m.x-pos.x,m.z-pos.z);
    if(m.hop){
      m.hop.t+=dt;const u=Math.min(1,m.hop.t/m.hop.dur);
      m.x=lerp(m.hop.sx,m.hop.tx,u);m.z=lerp(m.hop.sz,m.hop.tz,u);m.y=mobGround(m)+Math.sin(u*Math.PI)*m.hop.h;
      m.fr=u<0.85?2:3;
      if(u>=1){m.hop=null;m.y=mobGround(m);if(!m.hopsLeft)m.hopsLeft=0;m.hopsLeft--;m.fr=3;m.t=0.05;}
      return;
    }
    m.y=mobGround(m);
    if(m.st==='pet'){m.fr=0;m.petT-=dt;if(m.petT<=0){m.st='idle';m.t=rnd(1,3);}return;}
    if(pd<3.2&&(m.st!=='flee')&&Math.hypot(vel.x,vel.z)>4.5){m.st='alert';m.t=0.5;}
    if(m.st==='alert'){m.fr=5;m.t-=dt;if(m.t<=0){m.st='flee';m.hopsLeft=3;}return;}
    if(m.st==='flee'){
      if(m.hopsLeft>0){const dx=m.x-pos.x,dz=m.z-pos.z,d=Math.hypot(dx,dz)||1;const tx=m.x+dx/d*1.6+rnd(-.5,.5),tz=m.z+dz/d*1.6+rnd(-.5,.5);hopTo(m,clampHome(m,tx,tz).x,clampHome(m,tx,tz).z,0.34,0.5);}
      else{m.st='idle';m.t=rnd(1,3);}
      return;
    }
    m.t-=dt;
    if(m.st==='idle'){
      m.fr=(m.sub||0)===0?0:((m.sub===1)?(Math.floor(W.t*3)%2?1:0):4);
      if(m.t<=0){const r=Math.random();if(r<0.4){m.st='go';m.hopsLeft=1+((Math.random()*3)|0);}else{m.sub=(Math.random()*3)|0;m.t=rnd(1,3.2);}}
    }else if(m.st==='go'){
      if(m.hopsLeft>0){const a=rnd(0,6.283),d=rnd(0.7,1.5);let tx=m.x+Math.cos(a)*d,tz=m.z+Math.sin(a)*d;const c=clampHome(m,tx,tz);hopTo(m,c.x,c.z,0.4,0.55);}
      else{m.st='idle';m.sub=0;m.t=rnd(1.5,4);}
    }
  },
  duck(m,dt){
    const r=m.home.r,na=m.ang+m.dir*0.22*dt;
    if(staticHit(W.S,m.cx+Math.cos(na)*r,m.cz+Math.sin(na)*r,MOB_R*m.scale,true)&&!staticHit(W.S,m.x,m.z,MOB_R*m.scale,true))m.dir=-m.dir;   /* ada dermaga/benda di jalur: putar balik */
    else m.ang=na;
    m.x=m.cx+Math.cos(m.ang)*r;m.z=m.cz+Math.sin(m.ang)*r;m.y=m.water+0.02+Math.sin(W.t*2+m.ph)*0.02;
    const tx=-Math.sin(m.ang)*m.dir,tz=Math.cos(m.ang)*m.dir;m.flip=(tx*camRight.x+tz*camRight.z)>=0?1:-1;
    m.t-=dt;if(m.st==='dabble'){m.fr=4;if(m.t<=0){m.st='idle';m.t=rnd(4,9);}}else{m.fr=Math.floor(W.t*1.4+m.ph)%2;if(m.t<=0){m.st='dabble';m.t=1.1;}}
  },
  bird(m,dt){
    const pd=Math.hypot(m.x-pos.x,m.z-pos.z);
    if(m.fly){
      m.ang+=m.dir*0.45*dt;const r=m.home.r;m.x=m.home.x+Math.cos(m.ang)*r;m.z=m.home.z+Math.sin(m.ang)*r;
      m.y=mobGround(m)+m.alt+Math.sin(W.t*1.3+m.ph)*0.8;m.fr=[1,2,3,2][Math.floor(W.t*9+m.ph)%4];
      m.flip=((-Math.sin(m.ang)*m.dir)*camRight.x+(Math.cos(m.ang)*m.dir)*camRight.z)>=0?1:-1;
      m.t-=dt;if(m.t<=0){m.fly=false;m.st='idle';m.t=rnd(5,11);const a=rnd(0,6.283),r2=rnd(0,m.home.r*0.8);m.x=m.home.x+Math.cos(a)*r2;m.z=m.home.z+Math.sin(a)*r2;m.y=mobGround(m);m.fr=0;}
    }else{
      m.y=mobGround(m);m.fr=0;m.t-=dt;
      if(Math.floor(W.t*2+m.ph)%7===0){m.y+=0.05;}
      if(m.t<=0||pd<3){m.fly=true;m.alt=rnd(4,8);m.t=rnd(10,20);m.ang=Math.atan2(m.z-m.home.z,m.x-m.home.x);}
    }
  },
  butterfly(m,dt){
    m.t-=dt;if(m.t<=0||!m.tgt){m.t=rnd(1,2.4);const a=rnd(0,6.283),r=rnd(0,m.home.r);m.tgt={x:m.home.x+Math.cos(a)*r,z:m.home.z+Math.sin(a)*r,y:rnd(0.7,2.4)};}
    const dx=m.tgt.x-m.x,dz=m.tgt.z-m.z,d=Math.hypot(dx,dz)||1,sp=1.1;
    m.x+=dx/d*Math.min(sp*dt,d);m.z+=dz/d*Math.min(sp*dt,d);
    m.y+=(mobGround(m)+m.tgt.y+Math.sin(W.t*4+m.ph)*0.25-m.y)*Math.min(1,dt*2);
    m.fr=Math.floor(W.t*7+m.ph)%2;m.flip=(dx*camRight.x+dz*camRight.z)>=0?1:-1;
  },
  cat(m,dt){
    m.y=mobGround(m);
    if(m.st==='pet'){m.fr=0;m.petT-=dt;if(m.petT<=0){m.st='idle';m.t=rnd(2,5);}return;}
    m.t-=dt;
    if(m.st==='walk'){
      const dx=m.tgt.x-m.x,dz=m.tgt.z-m.z,d=Math.hypot(dx,dz);
      if(d<0.2){m.st='idle';m.t=rnd(3,8);m.sub=0;}
      else{const sp=1.0*dt;m.x+=dx/d*sp;m.z+=dz/d*sp;m.flip=(dx*camRight.x+dz*camRight.z)>=0?1:-1;m.fr=2+(Math.floor(W.t*4)%2);}
    }else{
      m.fr=m.sub===2?4:(Math.floor(W.t*0.9+m.ph)%3===0?1:0);
      if(m.t<=0){const r=Math.random();if(r<0.3){const a=rnd(0,6.283),rr=rnd(1,m.home.r),tg={x:m.home.x+Math.cos(a)*rr,z:m.home.z+Math.sin(a)*rr};if(!segBlocked(W.S,m.x,m.z,tg.x,tg.z,MOB_R*m.scale,true)){m.st='walk';m.tgt=tg;}else m.t=rnd(1,2);}else{m.sub=r<0.65?2:0;m.t=rnd(4,10);}}
    }
  },
  goat(m,dt){
    m.y=mobGround(m);
    if(m.st==='pet'){m.fr=0;m.petT-=dt;if(m.petT<=0){m.st='idle';m.t=rnd(2,5);}return;}
    m.t-=dt;
    if(m.st==='walk'){
      const dx=m.tgt.x-m.x,dz=m.tgt.z-m.z,d=Math.hypot(dx,dz);
      if(d<0.2){m.st='idle';m.t=rnd(3,7);}
      else{const sp=0.9*dt;m.x+=dx/d*sp;m.z+=dz/d*sp;m.flip=(dx*camRight.x+dz*camRight.z)>=0?1:-1;m.fr=1+(Math.floor(W.t*3.5)%2);}
    }else{
      m.fr=m.sub===1?3:0;
      if(m.t<=0){const r=Math.random();if(r<0.35){const a=rnd(0,6.283),rr=rnd(1,m.home.r),tg={x:m.home.x+Math.cos(a)*rr,z:m.home.z+Math.sin(a)*rr};if(!segBlocked(W.S,m.x,m.z,tg.x,tg.z,MOB_R*m.scale,true)){m.st='walk';m.tgt=tg;}else m.t=rnd(1,2);}else{m.sub=r<0.75?1:0;m.t=rnd(2,6);}}
    }
  }
};
function clampHome(m,x,z){const dx=x-m.home.x,dz=z-m.home.z,d=Math.hypot(dx,dz);if(d>m.home.r){return{x:m.home.x+dx/d*m.home.r,z:m.home.z+dz/d*m.home.r};}return{x,z};}
function updMob(m,dt){
  const dp=Math.hypot(m.x-pos.x,m.z-pos.z);
  if(dp>90){m.mesh.visible=false;return;}
  m.vt=(m.vt==null?rnd(3,9):m.vt)-dt;   /* hewan sesekali bersuara (hanya terdengar bila dekat) */
  if(m.vt<=0){m.vt=rnd(7,16);const v=m.kind==='duck'?'quack':m.kind==='cat'?'meow':m.kind==='goat'?'mbee':null;if(v&&W.started)W.sfxAt(v,m.x,m.z,16);}
  MOB[m.kind](m,dt);
  if(GROUND_MOB[m.kind]&&!m.fly&&!m.hop){   /* bergerak di tanah: tidak boleh menembus benda padat; membentur = berhenti berjalan */
    if(pushOutStatic(W.S,m,MOB_R*m.scale,true)){if(m.st==='walk'){m.st='idle';m.t=rnd(1.5,3);}if(m.kind==='cat'||m.kind==='goat')m.y=mobGround(m);}
  }
  setFrame(m.bb.tex,m.sheet,m.fr,0);
  m.mesh.visible=true;m.mesh.position.set(m.x,m.y,m.z);m.mesh.rotation.y=cam.yaw;m.mesh.rotation.x=-cam.pitch*0.4;
  m.mesh.scale.set(m.flip*m.scale,m.scale,1);
  if(m.interact){m.interact.x=m.x;m.interact.z=m.z;}
}

/* percikan air (masuk air, terjun): suara + butiran air */
W.splashAt=function(x,y,z,k){sfx.splash();const n=Math.round(14*(k||1));for(let i=0;i<n;i++){const a=rnd(0,6.283),r=rnd(0.2,1.2)*(k||1);emit(0,x+Math.cos(a)*0.3,y+0.05,z+Math.sin(a)*0.3,Math.cos(a)*r,rnd(2.5,5.5)*(k||1),Math.sin(a)*r,rnd(0.5,0.9),rnd(0.35,0.7),'#e8f6ff',{a:.85,g:11,grow:0.6});}};
/* --------------------------------------------------------------- fisika */
function groundAt(x,z){return W.S.H(x,z);}
function canMove(nx,nz,step){const g=groundAt(nx,nz),rise=g-(st.swim?pos.y+SWIM_SINK:pos.y),maxRise=st.grounded?Math.max(0.9*step+0.03,0.42):0.35;return rise<=maxRise;}
const STEP_UP=0.3;   /* setinggi ini otomatis dinaiki tanpa melompat */
/* permukaan yang bisa dipijak di (x,z): tanah, atau puncak benda berpijakan (c.top / o.top) yang tingginya tidak lebih dari y0+STEP_UP */
function supportAt(x,z,y0){
  const S=W.S;let g=groundAt(x,z);const lim=y0+STEP_UP;
  for(const c of S.circles){if(c.top==null||c.top>lim||c.top<=g)continue;if(Math.hypot(x-c.x,z-c.z)<c.r+0.12)g=c.top;}
  for(const o of S.obbs){if(o.top==null||o.enabled===false||o.top>lim||o.top<=g)continue;
    const dx=x-o.cx,dz=z-o.cz,lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;if(Math.abs(lx)<o.hx+0.12&&Math.abs(lz)<o.hz+0.12)g=o.top;}
  return g;
}
function resolve(){
  const S=W.S,B=S.bounds;
  for(const c of S.circles){if(c.seat&&W.seat===c.seat)continue;if(c.top!=null&&pos.y>=c.top-STEP_UP)continue;const dx=pos.x-c.x,dz=pos.z-c.z,rr=c.r+PR,d2=dx*dx+dz*dz;if(d2<rr*rr){const d=Math.sqrt(d2)||0.001;pos.x=c.x+dx/d*rr;pos.z=c.z+dz/d*rr;}}
  for(const o of S.obbs){
    if(!o.enabled)continue;
    if(o.top!=null&&pos.y>=o.top-STEP_UP)continue;   /* kaki sudah di atas benda berpijakan: tidak menghalangi */
    const dx=pos.x-o.cx,dz=pos.z-o.cz,lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;
    const qx=clamp(lx,-o.hx,o.hx),qz=clamp(lz,-o.hz,o.hz),ddx=lx-qx,ddz=lz-qz,d2=ddx*ddx+ddz*ddz;
    if(d2<PR*PR){let nx,nz;
      if(d2>1e-8){const d=Math.sqrt(d2);nx=qx+ddx/d*PR;nz=qz+ddz/d*PR;}
      else{const px=o.hx-Math.abs(lx),pz=o.hz-Math.abs(lz);if(px<pz){nx=(lx<0?-1:1)*(o.hx+PR);nz=lz;}else{nz=(lz<0?-1:1)*(o.hz+PR);nx=lx;}}
      pos.x=o.cx+nx*o.c+nz*o.s;pos.z=o.cz-nx*o.s+nz*o.c;}
  }
  if(B.r){const cx=B.cx||0,cz=B.cz||0,dx=pos.x-cx,dz=pos.z-cz,d=Math.hypot(dx,dz);if(d>B.r){pos.x=cx+dx/d*B.r;pos.z=cz+dz/d*B.r;}}
  else{pos.x=clamp(pos.x,B.x0,B.x1);pos.z=clamp(pos.z,B.z0,B.z1);}
}

/* ------------------------------------------------------------ garis fisika (debug) */
/* Tombol "Garis fisika" (atau tombol P): menampilkan SEMUA badan fisika sebagai kerangka garis 3D yang tembus pandang
   supaya jelas apa yang padat dan di mana:
     merah = benda padat (dinding)        hijau = benda yang bisa dipijak (garis atas = permukaan pijakan)
     jingga = NPC      kuning = hewan darat      cyan = badan pemain
     biru = batas dunia      ungu = kursi (titik duduk)      magenta = pintu pindah scene      abu-hijau = permukaan tanah di sekitar pemain
     oranye putus-putus = penghalang khusus hewan (papan dermaga) */
const PHYS={on:false,grp:null,dyn:[]};
const PHYS_COL={solid:0xff4d4d,top:0x38e060,npc:0xffa63a,mob:0xffe14a,player:0x3fe6ff,bound:0x5b8cff,seat:0xc070ff,exit:0xff4fd8,ground:0x6fae7a,mobOnly:0xff9a5a};
function physMat(col,op){return new THREE.LineBasicMaterial({color:col,transparent:true,opacity:op==null?0.95:op,depthTest:false,depthWrite:false,fog:false});}
function ringPts(out,cx,y,cz,r,seg){for(let i=0;i<seg;i++){const a=i/seg*6.2832,b=(i+1)/seg*6.2832;out.push(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r,cx+Math.cos(b)*r,y,cz+Math.sin(b)*r);}}
function cylPts(out,cx,cz,r,y0,y1,seg){ringPts(out,cx,y0,cz,r,seg);ringPts(out,cx,y1,cz,r,seg);for(let i=0;i<4;i++){const a=i*1.5708;out.push(cx+Math.cos(a)*r,y0,cz+Math.sin(a)*r,cx+Math.cos(a)*r,y1,cz+Math.sin(a)*r);}}
function boxPts(out,cx,cz,hx,hz,c,s,y0,y1){
  const P=(lx,lz)=>[cx+lx*c+lz*s,cz-lx*s+lz*c];
  const q=[P(-hx,-hz),P(hx,-hz),P(hx,hz),P(-hx,hz)];
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];out.push(a[0],y0,a[1],b[0],y0,b[1],a[0],y1,a[1],b[0],y1,b[1],a[0],y0,a[1],a[0],y1,a[1]);}
}
function lineObj(pts,col,op){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const l=new THREE.LineSegments(g,physMat(col,op));l.renderOrder=60;l.frustumCulled=false;return l;}
const PHYS_WALL=2.2;   /* tinggi garis untuk benda padat tanpa permukaan pijakan (hanya penanda; dinding itu sebenarnya tak terhingga tinggi) */
function physBuild(S){
  physClear();
  const grp=new THREE.Group();grp.userData.dyn=true;grp.renderOrder=60;PHYS.grp=grp;PHYS.dyn=[];
  const solid=[],top=[],seats=[],bound=[],exits=[];
  const H=(x,z)=>S.H(x,z);
  S.circles.forEach(c=>{if(c.npc)return;const y0=H(c.x,c.z);
    if(c.top!=null){cylPts(top,c.x,c.z,c.r,y0,c.top,16);ringPts(top,c.x,c.top,c.z,c.r*0.5,10);}   /* lingkaran kecil di atas = permukaan yang bisa dipijak */
    else cylPts(solid,c.x,c.z,c.r,y0,y0+PHYS_WALL,16);});
  S.obbs.forEach(o=>{const y0=H(o.cx,o.cz),pts=[];
    if(o.top!=null){boxPts(pts,o.cx,o.cz,o.hx,o.hz,o.c,o.s,y0,o.top);boxPts(pts,o.cx,o.cz,o.hx*0.5,o.hz*0.5,o.c,o.s,o.top,o.top);}
    else boxPts(pts,o.cx,o.cz,o.hx,o.hz,o.c,o.s,y0,y0+PHYS_WALL);
    const l=lineObj(pts,o.top!=null?PHYS_COL.top:PHYS_COL.solid);grp.add(l);PHYS.dyn.push(()=>{l.visible=o.enabled!==false;});});
  (S.mobObbs||[]).forEach(o=>{const y0=H(o.cx,o.cz),pts=[];boxPts(pts,o.cx,o.cz,o.hx,o.hz,o.c,o.s,y0,y0+0.8);grp.add(lineObj(pts,PHYS_COL.mobOnly,0.8));});
  (S.seats||[]).forEach(q=>{ringPts(seats,q.x,q.y+0.62,q.z,0.2,8);seats.push(q.x,q.y+0.62,q.z,q.x+q.fx*0.5,q.y+0.62,q.z+q.fz*0.5);});   /* garis kecil = arah hadap duduk */
  S.exits.forEach(e=>{if(e.show===false&&e.arrow===false)return;ringPts(exits,e.x,H(e.x,e.z)+0.12,e.z,e.r,28);});
  /* batas dunia: tirai garis setinggi 6 m */
  {const B=S.bounds,seg=(x0,z0,x1,z1)=>{const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/2));for(let i=0;i<n;i++){const xa=x0+(x1-x0)*i/n,za=z0+(z1-z0)*i/n,xb=x0+(x1-x0)*(i+1)/n,zb=z0+(z1-z0)*(i+1)/n,ya=H(xa,za),yb=H(xb,zb);
        bound.push(xa,ya,za,xb,yb,zb,xa,ya+6,za,xb,yb+6,zb,xa,ya,za,xa,ya+6,za);}};
    if(B.r){const cx=B.cx||0,cz=B.cz||0,n=48;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;seg(cx+Math.cos(a)*B.r,cz+Math.sin(a)*B.r,cx+Math.cos(b)*B.r,cz+Math.sin(b)*B.r);}}
    else{seg(B.x0,B.z0,B.x1,B.z0);seg(B.x1,B.z0,B.x1,B.z1);seg(B.x1,B.z1,B.x0,B.z1);seg(B.x0,B.z1,B.x0,B.z0);}}
  grp.add(lineObj(solid,PHYS_COL.solid),lineObj(top,PHYS_COL.top),lineObj(seats,PHYS_COL.seat),lineObj(bound,PHYS_COL.bound,0.55),lineObj(exits,PHYS_COL.exit,0.8));
  /* dinamis: NPC, hewan, pemain (dibangun sekali, digeser tiap frame) */
  S.npcs.forEach(n=>{const pts=[];cylPts(pts,0,0,0.5*n.scale,0,1.8*n.scale,14);const l=lineObj(pts,PHYS_COL.npc);grp.add(l);PHYS.dyn.push(()=>{l.position.set(n.x,n.y,n.z);});});
  S.mobs.forEach(m=>{if(!GROUND_MOB[m.kind]&&m.kind!=='duck')return;const pts=[];cylPts(pts,0,0,MOB_R*m.scale,0,0.7*m.scale,10);const l=lineObj(pts,PHYS_COL.mob);grp.add(l);PHYS.dyn.push(()=>{l.visible=!(m.kind==='bird'&&m.fly);l.position.set(m.x,m.y,m.z);});});
  {const pts=[];cylPts(pts,0,0,PR,0,1.8,14);ringPts(pts,0,0.9,0,PR,14);const l=lineObj(pts,PHYS_COL.player,1);grp.add(l);PHYS.dyn.push(()=>{l.position.set(pos.x,pos.y,pos.z);});}
  /* permukaan tanah di sekitar pemain: jaring 1 m x 1 m (23 x 23), mengikuti S.H; ikut berpindah bersama pemain */
  {const N=23,gg=new THREE.BufferGeometry(),arr=new Float32Array((N*(N-1)*2)*6);gg.setAttribute('position',new THREE.BufferAttribute(arr,3));
    const l=new THREE.LineSegments(gg,physMat(PHYS_COL.ground,0.55));l.renderOrder=59;l.frustumCulled=false;grp.add(l);
    let gx=1e9,gz=1e9;
    PHYS.dyn.push(()=>{
      const cx=Math.round(pos.x),cz=Math.round(pos.z);if(cx===gx&&cz===gz)return;gx=cx;gz=cz;let k=0;const h=(N-1)/2;
      for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=cx+i-h,z=cz+j-h,y=S.H(x,z)+0.02;
        if(i<N-1){const y2=S.H(x+1,z)+0.02;arr[k++]=x;arr[k++]=y;arr[k++]=z;arr[k++]=x+1;arr[k++]=y2;arr[k++]=z;}
        if(j<N-1){const y2=S.H(x,z+1)+0.02;arr[k++]=x;arr[k++]=y;arr[k++]=z;arr[k++]=x;arr[k++]=y2;arr[k++]=z+1;}}
      gg.setDrawRange(0,k/3);gg.attributes.position.needsUpdate=true;});}
  S.g.add(grp);PHYS.dyn.forEach(f=>f());
}
function physClear(){const g=PHYS.grp;if(!g)return;if(g.parent)g.parent.remove(g);g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});PHYS.grp=null;PHYS.dyn=[];}
function physSync(){if(PHYS.on&&PHYS.grp)for(let i=0;i<PHYS.dyn.length;i++)PHYS.dyn[i]();}
W.togglePhys=function(on){
  PHYS.on=on==null?!PHYS.on:!!on;
  const b=$('bPhys');if(b){b.classList.toggle('on',PHYS.on);b.setAttribute('aria-pressed',PHYS.on?'true':'false');}
  document.body.classList.toggle('physOn',PHYS.on);
  if(PHYS.on){if(W.S)physBuild(W.S);W.toast&&W.toast('Garis fisika: NYALA',1.6);}
  else{physClear();W.toast&&W.toast('Garis fisika: mati',1.4);}
};
W.physOn=()=>PHYS.on;
$('bPhys').addEventListener('click',()=>W.togglePhys());

/* ----------------------------------------------------------------- input */
const joy={id:null,cx:0,cy:0,x:0,y:0},look={id:null,lx:0,ly:0,mouse:false};
const JOY_R=56,JOY_DEAD=0.14,JOY_ZONE=0.55;       /* radius (px), zona mati, lebar area sentuh (porsi layar) */
const ptrs=new Set(),joyBase=$('joyBase'),joyKnob=$('joyKnob'),joyHint=$('joyHint');
function place(el,x,y){el.style.transform='translate3d('+x+'px,'+y+'px,0)';}
function joyShow(on){joyBase.style.display=joyKnob.style.display=on?'block':'none';document.body.classList.toggle('joyOn',on);}
function joyReset(){joy.id=null;joy.x=joy.y=0;joyShow(false);}
function joyMove(px,py){
  let dx=px-joy.cx,dy=py-joy.cy;const m=Math.hypot(dx,dy);
  if(m>JOY_R){const k=(m-JOY_R)/m;joy.cx+=dx*k;joy.cy+=dy*k;dx=dx/m*JOY_R;dy=dy/m*JOY_R;place(joyBase,joy.cx,joy.cy);}   /* pangkalan ikut jari: arah bisa dibalik tanpa menyeret jauh */
  const rx=dx/JOY_R,ry=-dy/JOY_R,r=Math.hypot(rx,ry);
  if(r<JOY_DEAD){joy.x=joy.y=0;}else{const s=(r-JOY_DEAD)/(1-JOY_DEAD)/r;joy.x=rx*s;joy.y=ry*s;}
  place(joyKnob,joy.cx+dx,joy.cy+dy);
}
function inputLocked(){return !W.started||W.busy||W.scripting||!!W.modalOpen||!!W.cine;}
window.addEventListener('keydown',e=>{
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
  if(!W.started){return;}
  if(W.cine&&W.cine.onKey&&W.cine.onKey(e))return;
  if(W.scripting){
    if(e.code==='Space'||e.code==='Enter'||e.code==='KeyE'){e.preventDefault();advance();}
    else if(e.code==='Escape'){if(!W.noSkip)abortDialog();}
    else if(/^Digit[1-4]$/.test(e.code)&&D.state==='choose'){pickChoice(+e.code.slice(5)-1);}
    return;
  }
  if(W.modalOpen){if(e.code==='Escape')closeModals();return;}
  keys.add(e.code);
  if(e.code==='Space'){e.preventDefault();st.jumpBuf=0.13;jumpHeld=true;}
  if(e.code==='KeyE'||e.code==='Enter')interact();
  if(e.code==='Escape'||e.code==='KeyM'){W.openMenu&&W.openMenu();}
  if(e.code==='KeyH')toggleUI();
  if(e.code==='KeyP')W.togglePhys();
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')jumpHeld=false;});
function dropPointers(){joyReset();look.id=null;ptrs.clear();}
window.addEventListener('blur',()=>{keys.clear();jumpHeld=false;dropPointers();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();jumpHeld=false;dropPointers();}});
window.addEventListener('orientationchange',dropPointers);
canvas.addEventListener('pointerdown',e=>{
  initAudio();
  if(!W.started||W.modalOpen)return;
  if(W.scripting||W.cine)return;
  /* tidak ada jari lain di layar tapi joystick/kamera masih "tertahan" = sisa event yang hilang: bersihkan */
  if(!ptrs.size&&(joy.id!==null||look.id!==null)){joyReset();look.id=null;}
  if(e.pointerType==='mouse'){look.id=e.pointerId;look.lx=e.clientX;look.ly=e.clientY;}
  else if(e.clientX<innerWidth*JOY_ZONE&&joy.id===null){
    let cx=e.clientX,cy=e.clientY;
    const hr=joyHint.getBoundingClientRect();   /* menyentuh penanda di pojok = joystick tetap di situ */
    if(hr.width){const hx=hr.left+hr.width/2,hy=hr.top+hr.height/2;if(Math.hypot(cx-hx,cy-hy)<JOY_R*1.5){cx=hx;cy=hy;}}
    joy.id=e.pointerId;joy.cx=cx;joy.cy=cy;joy.x=joy.y=0;
    place(joyBase,cx,cy);joyShow(true);joyMove(e.clientX,e.clientY);
  }
  else if(look.id===null){look.id=e.pointerId;look.lx=e.clientX;look.ly=e.clientY;}
  else return;
  ptrs.add(e.pointerId);
  try{canvas.setPointerCapture(e.pointerId);}catch(_){}
});
window.addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id)joyMove(e.clientX,e.clientY);
  else if(e.pointerId===look.id){cam.yawT-=(e.clientX-look.lx)*0.0065;if(W.fps&&!W.cine)W.fpsPitch=clamp(W.fpsPitch-(e.clientY-look.ly)*0.004,-0.7,0.6);else cam.pitchT=clamp(cam.pitchT+(e.clientY-look.ly)*0.004,0.2,1.15);look.lx=e.clientX;look.ly=e.clientY;}
});
function endPtr(e){ptrs.delete(e.pointerId);if(e.pointerId===joy.id)joyReset();if(e.pointerId===look.id)look.id=null;}
window.addEventListener('pointerup',endPtr);window.addEventListener('pointercancel',endPtr);canvas.addEventListener('lostpointercapture',endPtr);
canvas.addEventListener('wheel',e=>{cam.distT=clamp(cam.distT+e.deltaY*0.01,6,22);e.preventDefault();},{passive:false});
function bindBtn(el,down,up){
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();el.classList.add('down');try{el.setPointerCapture(e.pointerId);}catch(_){}if(W.started)down();});
  const rel=()=>{el.classList.remove('down');up&&up();};el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel);el.addEventListener('lostpointercapture',rel);
}
bindBtn($('btnAct'),()=>interact());
bindBtn($('btnJump'),()=>{if(!inputLocked()){st.jumpBuf=0.13;jumpHeld=true;}},()=>{jumpHeld=false;});
$('bMenu').addEventListener('click',()=>{W.openMenu&&W.openMenu();});
$('bCard').addEventListener('click',()=>{W.openCard&&W.openCard();});
function applySndIcon(){$('bSnd').innerHTML=svg(natureOn||sfxOn?'spk':'spkoff');}
$('bSnd').addEventListener('click',()=>{initAudio();const on=!(natureOn||sfxOn);W.setNature(on);W.setSfx(on);applySndIcon();});
applySndIcon();
/* layar penuh + kunci potret (dipanggil dari ketukan pengguna, mis. membuka amplop). Gagal diam-diam bila tidak didukung (mis. iPhone Safari). */
/* layar penuh otomatis di HP: bila belum layar penuh (atau baru keluar tanpa menekan tombol layar penuh), ketukan berikutnya memasukkannya lagi (dan mengunci tegak).
   Berhenti hanya bila tamu sendiri keluar lewat tombol layar penuh di menu. Di desktop hanya sekali, saat amplop dibuka. */
let fsOptOut=false;
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fsCan=()=>{const el=document.documentElement;return !!(el.requestFullscreen||el.webkitRequestFullscreen);};
W.autoFsTouch=()=>{if(fsOptOut||fsOn()||!fsCan()||!matchMedia('(pointer:coarse)').matches)return;W.enterFs();};
window.addEventListener('pointerup',W.autoFsTouch,true);
W.enterFs=function(){
  try{
    const el=document.documentElement,r=el.requestFullscreen||el.webkitRequestFullscreen;
    if(r&&!document.fullscreenElement&&!document.webkitFullscreenElement){
      const p=r.call(el);
      const lock=()=>{try{if(matchMedia('(pointer:coarse)').matches&&screen.orientation&&screen.orientation.lock){const q=screen.orientation.lock('portrait');if(q&&q.catch)q.catch(()=>{});}}catch(_){}};
      if(p&&p.then)p.then(lock,()=>{});else lock();
    }
  }catch(_){}
  setTimeout(resize,250);
};
$('bFs').addEventListener('click',()=>{try{const el=document.documentElement;if(document.fullscreenElement||document.webkitFullscreenElement){fsOptOut=true;(document.exitFullscreen||document.webkitExitFullscreen).call(document);}else{fsOptOut=false;const r=(el.requestFullscreen||el.webkitRequestFullscreen);if(r){const p=r.call(el);if(p&&p.catch)p.catch(()=>{});}}}catch(_){}setTimeout(resize,200);canvas.focus();});
function toggleUI(){const on=document.body.classList.toggle('uihide');if(on)W.toast('Tombol disembunyikan. Buka tombol ⋯ di kanan atas lalu tekan ikon kotak untuk menampilkan lagi.',3);}
$('bUI').addEventListener('click',toggleUI);
/* tombol mata: tampilkan/sembunyikan peta, misi, nama tempat, dan tulisan di bawah jam (pilihan diingat) */
/* ketuk Misi / Ruang Tamu / peta: langsung disembunyikan (display none). Tombol mata (bHud) menampilkannya lagi. */
const HUD_DIS=['objPill','roomPill','mini'];
const hudDisCount=()=>HUD_DIS.filter(id=>document.body.classList.contains('dis-'+id)).length;
function applyHud(){const off=document.body.classList.contains('hudhide')||hudDisCount()>0,b=$('bHud');b.innerHTML=svg(off?'eyeoff':'eye');b.classList.toggle('on',off);b.setAttribute('aria-label',off?'Tampilkan info layar':'Sembunyikan info layar');}
document.body.classList.toggle('hudhide',LS.get('uw_hud')==='1');applyHud();
const hudDismiss=(e,id)=>{e.stopPropagation();document.body.classList.add('dis-'+id);applyHud();sfx.click&&sfx.click();};
$('tl').addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#objPill,#roomPill');if(t)hudDismiss(e,t.id);});   /* delegasi: #roomPill dibuat belakangan oleh multi.js */
$('mini').addEventListener('click',e=>hudDismiss(e,'mini'));
$('tl').addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#objPill,#roomPill'))e.stopPropagation();});
$('bHud').addEventListener('click',()=>{
  if(hudDisCount()>0){   /* ada yang disembunyikan lewat ketukan: mata = tampilkan semuanya lagi */
    HUD_DIS.forEach(id=>document.body.classList.remove('dis-'+id));document.body.classList.remove('hudhide');LS.set('uw_hud','0');applyHud();W.toast('Peta, misi, dan nama tempat ditampilkan',1.8);return;}
  const off=document.body.classList.toggle('hudhide');LS.set('uw_hud',off?'1':'0');applyHud();W.toast(off?'Peta, misi, dan nama tempat disembunyikan':'Peta, misi, dan nama tempat ditampilkan',1.8);});
function setTopOpen(on){document.body.classList.toggle('topOpen',on);$('bTop').setAttribute('aria-expanded',on?'true':'false');}
$('bTop').addEventListener('click',()=>setTopOpen(!document.body.classList.contains('topOpen')));
/* popup ⋯ menutup: ketuk di luar, tekan Esc, atau memilih menu/kartu/layar penuh */
document.addEventListener('pointerdown',e=>{if(document.body.classList.contains('topOpen')&&!e.target.closest('#tr'))setTopOpen(false);},true);
addEventListener('keydown',e=>{if(e.code==='Escape'&&document.body.classList.contains('topOpen')){setTopOpen(false);e.stopPropagation();e.preventDefault();}},true);   /* Esc dengan popup terbuka: hanya menutup popup (bukan membuka menu) */
['bMenu','bCard','bFs','bPhys'].forEach(id=>$(id).addEventListener('click',()=>setTopOpen(false)));
/* suara untuk setiap tombol: pakai fase tangkap agar tidak terhalang stopPropagation tombol permainan */
const CLICK_SEL='button,.btn,#prompt,[role=button],select,.chk';
function clickKind(el){
  if(el.closest('#btnJump,#choices'))return null;   /* lompat dan pilihan dialog sudah punya suara sendiri */
  if(el.closest('#goBtn,.go,#btnAct,.act.gold,.act.pri'))return 'tapMain';
  if(el.closest('.mx,[data-close],#cineSkip,#newBtn'))return 'tapBack';
  return 'tap';
}
function tapSound(e){
  const t=e.target&&e.target.closest?e.target.closest(CLICK_SEL):null;if(!t||t.disabled)return;
  const k=clickKind(t);if(!k)return;initAudio();sfx[k]();
}
document.addEventListener('pointerdown',tapSound,true);
document.addEventListener('click',e=>{if(e.detail===0)tapSound(e);},true);   /* tombol ditekan lewat papan ketik */
addEventListener('resize',resize);

/* --------------------------------------------------------------- interaksi */
let curAct=null;
function pickAction(){
  const S=W.S;if(!S||inputLocked())return null;
  if(W.seat)return{x:pos.x,z:pos.z,r:99,label:'Berdiri',act:()=>W.stand()};
  let best=null,bd=1e9;
  const test=(it)=>{
    if(it.enabled&&!it.enabled())return;
    const d=Math.hypot(it.x-pos.x,it.z-pos.z);if(d<it.r&&d<bd){bd=d;best=it;}
  };
  S.interacts.forEach(test);S.npcs.forEach(n=>test(n.interact));S.mobs.forEach(m=>{if(m.interact&&m.petT<=0)test(m.interact);});
  return best;
}
/* ----------------------------------------------------------- duduk di kursi */
W.seat=null;
const SIT_FWD=W.SIT_FWD=0.12;
W.seatOcc=new Map();   /* kursi -> {id,name} tamu lain yang sedang duduk (dikelola multi.js) */
W.sit=function(s){
  if(W.seat||inputLocked())return;
  const o=W.seatOcc.get(s.id);if(o){W.toast('Kursi ini sedang dipakai '+(o.name||'tamu lain'),2.2);return;}
  W.seat=s;st.sfx=s.fx;st.sfz=s.fz;pos.set(s.x,s.y,s.z);vel.set(0,0,0);st.vy=0;st.grounded=true;st.faceX=s.fx;st.faceZ=s.fz;
  cam.yawT=Math.atan2(-s.fx,-s.fz);if(W.fps)W.fpsPitch=0.04;
  sfx.sit();W.toast('Kamu duduk. Geser joystick atau tekan Aksi untuk berdiri.',2.4);
  if(W.onSeat)W.onSeat(s);
};
W.stand=function(msg){
  const s=W.seat;if(!s)return;W.seat=null;sfx.stand();
  const x=s.x-s.fx*0.75,z=s.z-s.fz*0.75;pos.set(x,W.S?W.S.H(x,z):s.y,z);vel.set(0,0,0);   /* berdiri di belakang kursi */
  if(W.onSeat)W.onSeat(null);
  if(msg)W.toast(msg,2.6);
};
function interact(){
  if(W.scripting){advance();return;}
  const a=pickAction();if(!a)return;
  initAudio();a.act(a);
}
W.interact=interact;

/* ------------------------------------------------------------- minimap */
function drawMini(){
  const S=W.S;if(!S||!S.mini)return;
  const c=$('mini').getContext('2d'),SZ=184,Hh=92,M=S.mini;c.clearRect(0,0,SZ,SZ);c.save();c.beginPath();c.arc(Hh,Hh,Hh-2,0,6.2832);c.clip();
  const sc=(Hh*2-8)/Math.max(M.x1-M.x0,M.z1-M.z0),cx=(M.x0+M.x1)/2,cz=(M.z0+M.z1)/2;
  const mx=x=>Hh+(x-cx)*sc,mz=z=>Hh+(z-cz)*sc;
  c.fillStyle=M.bg||'#5d9c5a';c.fillRect(0,0,SZ,SZ);
  (M.shapes||[]).forEach(s=>{c.fillStyle=s.col;if(s.t==='c'){c.beginPath();c.arc(mx(s.x),mz(s.z),s.r*sc,0,6.2832);c.fill();}else c.fillRect(mx(s.x-s.w/2),mz(s.z-s.h/2),s.w*sc,s.h*sc);});
  S.npcs.forEach(n=>{c.fillStyle='#f3b25a';c.beginPath();c.arc(mx(n.x),mz(n.z),3.2,0,6.2832);c.fill();});
  S.exits.forEach(e=>{if(e.show===false||(e.enabled&&!e.enabled()))return;c.fillStyle='#fff';c.strokeStyle='#c9a24b';c.lineWidth=2;c.beginPath();c.arc(mx(e.x),mz(e.z),4,0,6.2832);c.fill();c.stroke();});
  const t=W.obj.target&&W.objPos(W.obj.target);
  if(t){const px=mx(t.x),pz=mz(t.z),k=1+0.25*Math.sin(W.t*5);c.strokeStyle='#e8cd82';c.lineWidth=2.5;c.beginPath();c.arc(px,pz,7*k,0,6.2832);c.stroke();c.fillStyle='#e8cd82';c.beginPath();c.arc(px,pz,3,0,6.2832);c.fill();}
  c.translate(mx(pos.x),mz(pos.z));c.rotate(Math.atan2(st.faceZ,st.faceX)+Math.PI/2);
  c.fillStyle='#fff';c.strokeStyle='#2b2233';c.lineWidth=2;c.beginPath();c.moveTo(0,-8);c.lineTo(6,6);c.lineTo(-6,6);c.closePath();c.fill();c.stroke();
  c.restore();c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=3;c.beginPath();c.arc(Hh,Hh,Hh-2,0,6.2832);c.stroke();
}
W.objPos=function(t){if(!t)return null;if(typeof t==='function')return t();if(t.x!=null)return t;return null;};

/* ------------------------------------------------------------ hitung mundur */
function updCountdown(){
  const ms=W.EV.date-Date.now();
  let txt;
  if(ms>0){const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);txt='Hari-H: '+(d>0?d+' hari ':'')+h+' jam '+m+' menit lagi';}
  else if(Date.now()<W.EV.end)txt='Acara sedang berlangsung';
  else txt='Acara telah usai · jazakumullahu khairan';
  let sh=txt;if(ms>0){const d=Math.floor(ms/864e5);sh=d>0?'Hari-H: '+d+' hari lagi':'Hari-H: '+Math.floor(ms%864e5/36e5)+' jam lagi';}else sh=Date.now()<W.EV.end?'Sedang berlangsung':'Acara usai';
  $('cdown').innerHTML='<span class="full">'+txt+'</span><span class="short">'+sh+'</span>';W.countdownText=txt;
}
function updClock(){
  const h=Math.floor(W.env.hour)%24,m=Math.floor((W.env.hour-Math.floor(W.env.hour))*60);
  const night=(W.S&&W.S.light)?(W.env.hour<6||W.env.hour>=17.5):envC.nf>0.5;   /* interior: ikon mengikuti jam acara, bukan cahaya ruangan */
  $('clock').innerHTML=(night?'🌙':'☀️')+' '+String(h).padStart(2,'0')+'.'+String(m).padStart(2,'0')+' <i>menuju '+W.EV.main.mulai.replace(':','.')+'</i>';
}

/* --------------------------------------------------------------- loop utama */
let wasAct=false,wasWater=false,last=performance.now(),miniT=0,ambT=3,uiT=0,stepAcc=0;
function update(dt){
  W.t+=dt;const S=W.S;
  const fwd={x:-Math.sin(cam.yaw),z:-Math.cos(cam.yaw)},rgt={x:Math.cos(cam.yaw),z:-Math.sin(cam.yaw)};
  camRight.x=rgt.x;camRight.z=rgt.z;camFwd.x=fwd.x;camFwd.z=fwd.z;
  /* waktu simulasi */
  const E=W.env;
  if(E.slide!=null){const diff=E.slide-E.hour;if(Math.abs(diff)<0.02){E.hour=E.slide;E.slide=null;}else E.hour+=Math.sign(diff)*Math.min(Math.abs(diff),0.35*dt);}
  else if(E.run&&W.started)E.hour=Math.min(24,E.hour+0.0035*dt);
  if(W.toastT!==undefined){}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('show');}
  updDialog(dt);
  if(!S){return;}
  S.t+=dt;

  /* goyang kepala saat berjalan (orang pertama bebas, di luar sinematik) */
  if(W.fps&&!W.cine){const mv=clamp(Math.hypot(vel.x,vel.z)/SPEED_RUN,0,1)*(st.grounded?1:0);bobP+=dt*mv*13;W.fpsBob=(W.fpsBob||0)+(Math.sin(bobP)*0.05*mv-(W.fpsBob||0))*damp(14,dt);}
  /* ----- input -> gerak ----- */
  /* berdiri bila ada gerakan atau lompat saat duduk */
  if(W.seat&&!inputLocked()){
    const jm=joy.id!==null&&Math.hypot(joy.x,joy.y)>0.4;
    if(jm||['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k))||st.jumpBuf>0){st.jumpBuf=0;jumpHeld=false;W.stand();}
  }
  const live=!inputLocked()&&!W.seat;
  let ix=0,iy=0,run=false;
  if(live){
    if(keys.has('KeyA')||keys.has('ArrowLeft'))ix-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))ix+=1;
    if(keys.has('KeyW')||keys.has('ArrowUp'))iy+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))iy-=1;
    if(keys.has('KeyQ'))cam.yawT+=1.9*dt;if(keys.has('KeyR'))cam.yawT-=1.9*dt;
    run=keys.has('ShiftLeft')||keys.has('ShiftRight');
    if(joy.id!==null){ix+=joy.x;iy+=joy.y;}
  }
  let mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag;mag=1;}
  let speed;
  if(joy.id!==null&&mag>0.02)speed=mag<0.7?SPEED_WALK*mag/0.7:SPEED_WALK+(SPEED_RUN-SPEED_WALK)*clamp((mag-0.7)/0.25,0,1);   /* kurva mulus: pelan -> jalan -> lari */
  else speed=run?SPEED_RUN:SPEED_WALK;
  if(!live)speed=0;
  if(st.swim)speed*=SWIM_SPEED;
  if(!live)st.jumpBuf=0;
  const cm=W.cineMove;
  let tx=(rgt.x*ix+fwd.x*iy)*speed,tz=(rgt.z*ix+fwd.z*iy)*speed;
  if(cm){const dx=cm.x-pos.x,dz=cm.z-pos.z,d=Math.hypot(dx,dz);if(d<cm.stop){const r=cm.res;W.cineMove=null;r&&r();}else{tx=dx/d*cm.speed;tz=dz/d*cm.speed;if(!cm.keepFace){st.faceX=dx/d;st.faceZ=dz/d;}}}
  const k=st.grounded?(mag>0.02||cm?14:20):5;
  vel.x+=(tx-vel.x)*damp(k,dt);vel.z+=(tz-vel.z)*damp(k,dt);
  st.jumpBuf-=dt;
  if(st.grounded)st.coyote=0.1;else st.coyote-=dt;
  if(st.jumpBuf>0&&st.coyote>0&&live&&!st.swim){st.vy=JUMPV;st.grounded=false;st.coyote=0;st.jumpBuf=0;st.jumping=true;st.sq.y=1.25;st.sq.v=0;sfx.jump();}
  if(st.jumping&&!jumpHeld&&st.vy>0){st.vy*=0.55;st.jumping=false;}
  if(!st.grounded)st.vy-=GRAV*dt;
  const y0=pos.y;   /* tinggi sebelum bergerak: dipakai untuk mendarat di atas benda berpijakan */
  pos.y+=st.vy*dt;
  const nSub=Math.max(1,Math.ceil(Math.hypot(vel.x,vel.z)*dt/0.4)),sdt=dt/nSub;
  for(let i=0;i<nSub;i++){
    const sx=Math.abs(vel.x*sdt),sz=Math.abs(vel.z*sdt);
    const nx=pos.x+vel.x*sdt;if(canMove(nx,pos.z,sx))pos.x=nx;else vel.x*=0.2;
    const nz=pos.z+vel.z*sdt;if(canMove(pos.x,nz,sz))pos.z=nz;else vel.z*=0.2;
    resolve();
  }
  const g=groundAt(pos.x,pos.z),gs=supportAt(pos.x,pos.z,y0);st.gs=gs;
  /* ----- berenang: scene boleh punya S.waterAt(x,z) -> tinggi permukaan air (atau null). Air dalam = berenang. ----- */
  const wy=S.waterAt?S.waterAt(pos.x,pos.z):null,sw=wy!=null&&wy-g>SWIM_DEPTH&&(st.swim||pos.y<=wy+0.05);
  if(st.exitT>0)st.exitT-=dt;
  if(sw){
    if(!st.swim){st.swim=true;if(st.vy<-3)W.splashAt(pos.x,wy,pos.z,Math.min(1.6,-st.vy/9));if(!st.swamOnce){st.swamOnce=true;W.toast('Kamu berenang! Gerakkan karakter seperti biasa; naik ke tepi kolam untuk keluar.',3.2);}}
    st.vy=0;st.grounded=true;st.jumping=false;st.wy=wy;
    pos.y+=(wy-SWIM_SINK+Math.sin(W.t*2.2)*0.05-pos.y)*damp(8,dt);
  }else{
    if(st.swim){st.swim=false;st.exitT=0.45;}
  }
  if(sw){/* sedang berenang: ketinggian sudah diatur di atas */}
  else if(st.grounded&&st.vy<=0&&pos.y-gs<0.35){if(st.exitT>0&&pos.y<gs-0.02)pos.y+=(gs-pos.y)*damp(12,dt);else pos.y=gs;}   /* keluar dari air: naik ke tepi dengan mulus */
  else if(pos.y<=gs){if(st.vy<-5){st.sq.y=0.7;st.sq.v=0;sfx.land();}pos.y=gs;st.vy=0;st.grounded=true;st.jumping=false;}
  else st.grounded=false;
  {const wn=W.started&&st.grounded&&stepKindAt()==='water';if(wn&&!wasWater)sfx.splash();wasWater=wn;}

  /* ----- animasi sprite pemain ----- */
  const sp=Math.hypot(vel.x,vel.z);
  if(sp>0.7&&!W.cineMove&&!W.scripting){st.faceX=vel.x/sp;st.faceZ=vel.z/sp;}   /* saat dialog (termasuk sisa meluncur setelah mundur) tetap menghadap lawan bicara */
  if(st.swim&&sp>0.9&&Math.random()<dt*14)emit(0,pos.x+rnd(-.5,.5),st.wy+0.06,pos.z+rnd(-.5,.5),rnd(-.4,.4),rnd(.6,1.4),rnd(-.4,.4),0.55,rnd(.28,.5),'#e8f6ff',{a:.7,g:4,grow:.5});
  if(W.fps){const cf={x:-Math.sin(cam.yaw),z:-Math.cos(cam.yaw)};st.faceX=cf.x;st.faceZ=cf.z;}
  st.viewK=pickView(st.faceX,st.faceZ,rgt,fwd,st.viewK);
  let frame,row=ROWMAP[st.viewK],flip=st.viewK>4;
  const sitNow=!!W.seat&&(st.sitK||0)>0.5;   /* duduk di kursi: pakai sprite duduk khusus, bukan sprite berdiri yang dipendekkan */
  if(st.wave>0&&!sitNow){st.wave-=dt;row=5;frame=Math.floor(W.t*3)%2;flip=false;}
  else if(!st.grounded){frame=st.vy>0?6:7;}
  else if(sp>0.9){
    st.walkT+=dt*(2.2+sp*0.9);const idx=Math.floor(st.walkT)%4;frame=2+idx;
    if(idx!==st.lastStep&&(idx===0||idx===2)){sfx.step(stepKindAt());const sk=stepKindAt();if(sk==='grass'&&sp>7&&Math.random()<0.6)emit(0,pos.x,pos.y+0.1,pos.z,rnd(-.6,.6),rnd(.4,.9),rnd(-.6,.6),0.5,0.4,'#d8e6c0',{a:.5,grow:1});}
    st.lastStep=idx;
  }else{st.idleT+=dt;frame=Math.floor(st.idleT/0.55)%2;st.lastStep=-1;}
  if(sitNow){frame=2+ROWMAP[st.viewK];row=5;}
  if(playerBB){
    setFrame(playerBB.tex,playerSheet,frame,row);
    st.sq.v+=(-140*(st.sq.y-1)-13*st.sq.v)*dt;st.sq.y+=st.sq.v*dt;st.sitK=(st.sitK||0)+((W.seat?1:0)-(st.sitK||0))*damp(10,dt);const sk=st.sitK;
    const syy=clamp(st.sq.y,0.6,1.4),sxx=1/Math.pow(clamp(st.sq.y,0.6,1.4),0.6);
    playerBB.mesh.position.copy(pos);playerBB.mesh.position.y+=0.19*sk;playerBB.mesh.position.x+=(st.sfx||0)*SIT_FWD*sk;playerBB.mesh.position.z+=(st.sfz||0)*SIT_FWD*sk;   /* badan sedikit di depan sandaran */   /* pinggul tepat di permukaan dudukan (0,6) */playerBB.mesh.rotation.y=cam.yaw;playerBB.mesh.rotation.x=-cam.pitch*0.55;
    playerBB.mesh.scale.set(sxx*(flip?-1:1),syy,1);{const cd=Math.hypot(camera.position.x-pos.x,camera.position.z-pos.z),fo=clamp((cd-0.5)/0.9,0,1);   /* memudar halus saat kamera mendekat/menembus badan (bukan hilang mendadak) */
      playerBB.mat.transparent=fo<1;playerBB.mat.opacity=fo;playerBB.mesh.visible=W.started&&cam.fpK<0.5&&fo>0.02;}
  }

  /* ----- entitas scene ----- */
  S.npcs.forEach(n=>updNPC(n,dt,rgt,fwd));
  S.mobs.forEach(m=>updMob(m,dt));
  if(W.afterUpdate)W.afterUpdate(dt,rgt,fwd);
  S.ups.forEach(f=>f(dt,S));
  physSync();
  /* bayangan */
  let sc=0;
  const put=(x,y,z,r)=>{if(sc>=SH_MAX)return;dummy.position.set(x,y+0.07,z);dummy.scale.setScalar(r);dummy.updateMatrix();shadowMesh.setMatrixAt(sc++,dummy.matrix);};
  if(W.started&&cam.fpK<0.5&&!st.swim)put(pos.x,Math.max(st.gs!=null?st.gs:groundAt(pos.x,pos.z),S.waterY!=null&&S.inWater&&S.inWater(pos.x,pos.z)?S.waterY:-99),pos.z,clamp(1-(pos.y-(st.gs!=null?st.gs:groundAt(pos.x,pos.z)))*0.1,0.35,1)*1.1);
  W.ents.forEach(e=>{if(e.mesh.visible&&!(e.kind==='butterfly')&&!(e.kind==='bird'&&e.fly)){const gy=groundAt(e.x,e.z);put(e.x,e.type==='mob'&&e.water!=null?e.water:gy,e.z,(e.type==='npc'?1.0*e.scale:e.sr*1.4)*(e.type==='mob'?clamp(1-(e.y-gy)*0.5,0.4,1):1));}});
  W.extraEnts.forEach(e=>{if(e.mesh.visible)put(e.x,groundAt(e.x,e.z),e.z,1.0);});
  shadowMesh.count=sc;shadowMesh.instanceMatrix.needsUpdate=true;

  /* ----- aksi terdekat + tombol ----- */
  const act=pickAction();curAct=act;
  const showAct=!!act;
  if(showAct&&!wasAct&&W.started)sfx.prompt();wasAct=showAct;
  $('prompt').classList.toggle('show',showAct&&W.started);
  $('btnAct').classList.toggle('ready',showAct&&W.started&&!inputLocked());
  if(act){const lab=typeof act.label==='function'?act.label():act.label;if($('ptxt').textContent!==lab)$('ptxt').textContent=lab;}
  /* penanda tujuan */
  const tp=W.objPos(W.obj.target);
  if(tp&&!W.fps&&!W.cine){marker.visible=true;marker.position.set(tp.x,(tp.y!=null?tp.y:S.H(tp.x,tp.z))+(tp.h||3.1)+Math.sin(W.t*3)*0.15,tp.z);}else marker.visible=false;
  /* pintu keluar */
  if(!W.busy&&W.started&&!W.scripting&&!W.modalOpen){
    for(const e of S.exits){if(e.enabled&&!e.enabled()){continue;}if(Math.hypot(pos.x-e.x,pos.z-e.z)<e.r){if(e.go)e.go(e);break;}}
  }
  /* suara latar */
  natureTick(dt);

  updParticles(dt);ambientPetals(dt);
  /* HUD */
  uiT-=dt;if(uiT<=0){uiT=1;updCountdown();}
  if(((W.t*1.25)|0)!==(((W.t-dt)*1.25)|0))updClock();
  miniT++;if(W.started&&miniT%6===0)drawMini();

  /* ----- kamera ----- */
  if(!W.started){
    cam.yaw+=dt*0.1;const R=S.def.menuOrbit||32;
    const cx0=S.def.menuCenter?S.def.menuCenter.x:0,cz0=S.def.menuCenter?S.def.menuCenter.z:0;
    camera.position.set(cx0+Math.sin(cam.yaw)*R,groundAt(cx0,cz0)+(S.def.menuHeight||11),cz0+Math.cos(cam.yaw)*R);camera.lookAt(cx0,groundAt(cx0,cz0)+4,cz0);
  }else{
    camEase=Math.max(0,camEase-dt);cam.yaw+=(cam.yawT-cam.yaw)*damp(camEase>0?4:10,dt);cam.pitch+=(cam.pitchT-cam.pitch)*damp(5,dt);cam.dist+=(cam.distT-cam.dist)*damp(5,dt);
    {const f=W.camFocus,kk=damp(camEase>0?4:9,dt);cam.tx+=((f?f.x:pos.x)-cam.tx)*kk;cam.tz+=((f?f.z:pos.z)-cam.tz)*kk;cam.lift=(cam.lift||0)+((f?f.lift:0)-(cam.lift||0))*damp(5,dt);}
    cam.ty+=(pos.y-cam.ty)*damp(5,dt);
    const cosP=Math.cos(cam.pitch);
    let cx=cam.tx+Math.sin(cam.yaw)*cosP*cam.dist,cz=cam.tz+Math.cos(cam.yaw)*cosP*cam.dist,cy=cam.ty+1.3+Math.sin(cam.pitch)*cam.dist;
    const cc=S.camClamp;if(cc){cx=clamp(cx,cc.x0,cc.x1);cz=clamp(cz,cc.z0,cc.z1);cy=Math.min(cy,cc.ymax);}
    cy=Math.max(cy,groundAt(cx,cz)+1.2);
    /* orang ketiga <-> orang pertama dicampur mulus (sinematik jalan: langsung; dialog: sekitar setengah detik) */
    cam.fpK+=((W.fps?1:0)-cam.fpK)*(W.cine?1:damp(camEase>0?4:7,dt));if(Math.abs((W.fps?1:0)-cam.fpK)<0.002)cam.fpK=W.fps?1:0;
    const fk=cam.fpK;let lx=cam.tx,ly=cam.ty+1.0-(cam.lift||0),lz=cam.tz;
    if(fk>0){const ey=pos.y+1.6-0.35*(st.sitK||0)+(W.fpsBob||0),cp=Math.cos(W.fpsPitch);
      cx+=(pos.x-cx)*fk;cy+=(ey-cy)*fk;cz+=(pos.z-cz)*fk;
      lx+=(pos.x-Math.sin(cam.yaw)*cp-lx)*fk;ly+=(ey+Math.sin(W.fpsPitch)-ly)*fk;lz+=(pos.z-Math.cos(cam.yaw)*cp-lz)*fk;}
    camera.position.set(cx,cy,cz);camera.lookAt(lx,ly,lz);
  }
  const fovGoal=(cam.baseFov||50)+(sp>7.5?4:0)+(W.fps?12:0);cam.fov+=(fovGoal-cam.fov)*damp(4,dt);
  if(Math.abs(camera.fov-cam.fov)>0.02){camera.fov=cam.fov;camera.updateProjectionMatrix();}
  applyEnv(dt);
}
function frame(now){
  const raw=(now-last)/1000,dt=Math.min(0.05,raw);last=now;perfWatch(raw);
  if(!document.hidden){update(dt);
    renderer.render(scene,camera);}
  requestAnimationFrame(frame);
}
W.startLoop=function(){resize();requestAnimationFrame(frame);};
W.resize=resize;
W.applyQuality=function(q){QUAL=q;LS.set('uw_q',q);resScale=1;LS.set('uw_rs','1');perf.steps=0;applyPixelRatio();resize();};
/* pantau FPS: bila rata-rata < 30 selama ~3 detik, turunkan kualitas satu tingkat (maks 3 kali) */
const perf={warm:0,n:0,sum:0,steps:0};
function perfWatch(raw){
  if(!W.started||W.busy||document.hidden||perf.steps>=3){perf.warm=3;perf.n=perf.sum=0;return;}
  if(perf.warm>0){perf.warm-=raw;return;}
  perf.n++;perf.sum+=Math.min(raw,0.25);
  if(perf.sum<3)return;
  const fps=perf.n/perf.sum;perf.n=perf.sum=0;
  if(fps>=30)return;
  perf.steps++;perf.warm=2;
  if(QUAL==='hi'){QUAL='lo';LS.set('uw_q','lo');}
  else{resScale=Math.max(0.55,resScale-0.15);LS.set('uw_rs',String(resScale));}
  applyPixelRatio();resize();
  W.toast('Grafis diturunkan otomatis agar lebih mulus',2.6);
  if(W.onQualityAuto)W.onQualityAuto(QUAL,resScale);
}
W.toggleUI=toggleUI;
W.canvas=canvas;W.keys=keys;
W.camVec={right:camRight,fwd:camFwd};
W.groundAt=groundAt;W.STEP=sfx;
W.cineBob=0;
})();
