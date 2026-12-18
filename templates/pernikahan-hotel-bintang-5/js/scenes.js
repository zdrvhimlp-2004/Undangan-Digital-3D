/* =====================================================================
   scenes.js — empat scene dunia undangan
   Setiap scene dibangun saat dimasuki dan dibuang (geometri, material,
   tekstur) saat ditinggalkan. Prop berulang memakai InstancedMesh dan
   semua bayangan makhluk memakai satu InstancedMesh, sehingga ringan.
   Gerbang Walimah · Taman Kelinci · Halaman Walimah · Pelaminan (+ Air Terjun sebagai tempat bonus)
   ===================================================================== */
(function(){
'use strict';
const W=window.W,THREE=W.THREE,CFG=W.CFG;
const {clamp,lerp,sstep,fbm,mulberry32,rnd,pick,mat,box,canvasTex}=W;
const K=()=>W.quality()==='lo'?0.55:1;       /* faktor jumlah objek */

/* ------------------------------------------------------------------ util */
function distSeg(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az;let t=((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1);t=clamp(t,0,1);return Math.hypot(px-(ax+dx*t),pz-(az+dz*t));}
function pathDist(path,x,z){let d=1e9;for(let i=0;i<path.length-1;i++)d=Math.min(d,distSeg(x,z,path[i][0],path[i][1],path[i+1][0],path[i+1][1]));return d;}
const cGrassA=new THREE.Color('#86c864'),cGrassB=new THREE.Color('#5aa752'),cHill=new THREE.Color('#9bb894'),cMist=new THREE.Color('#c9dacb'),cPath=new THREE.Color('#d6bf92'),cPlaza=new THREE.Color('#ddd0b0');
function grassCol(c,x,z,h){
  const n=fbm(x*0.08+100,z*0.08+100);c.copy(cGrassA).lerp(cGrassB,clamp((n-0.3)/0.4,0,1));
  c.lerp(cHill,sstep(6,16,h));c.lerp(cMist,sstep(18,30,h));return c;
}
function flatMask(flats,x,z){let m=1;for(const f of flats){const d=Math.hypot(x-f.x,z-f.z);if(d<f.r+f.b){const t=d<=f.r?0:(d-f.r)/f.b,s=t*t*(3-2*t);if(s<m)m=s;}}return m;}
/* lapisan datar (karpet, hiasan lantai): materialnya diberi polygonOffset supaya selalu menang atas permukaan di bawahnya
   tanpa berkelip (z-fighting); lvl lebih besar = lebih di depan. strip() juga mengikuti tinggi tanah. */
function decalMat(col,lvl){return new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-lvl,polygonOffsetUnits:-lvl*4});}
function strip(S,cx,w,z0,z1,off,col,lvl){
  const n=Math.max(1,Math.ceil(Math.abs(z1-z0)/1.5)),pos=[],idx=[];
  for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n;[-1,1].forEach(s=>{const x=cx+s*w/2;pos.push(x,S.H(x,z)+off,z);});}
  for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const m=new THREE.Mesh(g,decalMat(col,lvl));m.frustumCulled=false;S.g.add(m);return m;
}
function edgeRise(x,z,cx,cz,r0,r1,amp){const e=clamp((Math.hypot(x-cx,z-cz)-r0)/r1,0,1);return e*e*(3-2*e)*amp;}

/* tulisan di kanvas */
function textFit(x,txt,cx,cy,maxW,font,size){let s=size;x.font=font.replace('{s}',s);while(x.measureText(txt).width>maxW&&s>10){s-=2;x.font=font.replace('{s}',s);}x.fillText(txt,cx,cy);}
/* papan bertiang yang benar: papan = balok tipis yang digantung DI ANTARA dua tiang (tiang di luar tepi papan, tidak menembus), teks di kedua sisi.
   o:{w,h,x,y,z,tex,postM,boardM,bottom,top} (koordinat lokal grup g) */
function hangBoard(g,o){
  const bm=o.boardM||o.postM,w=o.w,h=o.h,z=o.z||0,x0=o.x||0;
  box(g,w+0.2,h+0.14,0.1,bm,x0,o.y,z);
  const mk=(dz,ry)=>{const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:o.tex}));f.position.set(x0,o.y,z+dz);f.rotation.y=ry;g.add(f);};
  mk(0.062,0);mk(-0.062,Math.PI);
  const px=w/2+0.17;
  [-1,1].forEach(sg=>box(g,0.18,o.top-o.bottom,0.18,o.postM,x0+sg*px,(o.top+o.bottom)/2,z));
  /* fisika (o.S = scene): papan rendah = dinding melintang di antara kedua tiang (tidak bisa lewat di bawah papan, tidak tembus tiang);
     papan tinggi (palang di atas jalan) = hanya kedua tiangnya yang padat, jalan di bawahnya tetap terbuka. */
  if(o.S){
    g.updateMatrixWorld(true);
    if(o.y-h/2<2.4){const c=g.localToWorld(new THREE.Vector3(x0,0,z));W.addOBB(o.S,c.x,c.z,px+0.12,0.16,g.rotation.y,true);}
    else[-1,1].forEach(sg=>{const c=g.localToWorld(new THREE.Vector3(x0+sg*px,0,z));W.addCircle(o.S,c.x,c.z,0.2);});
  }
}
function signTex(w,h,l1,l2,opts){
  opts=opts||{};
  return canvasTex(w,h,(x)=>{
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,opts.c1||'#fbf6ec');g.addColorStop(1,opts.c2||'#efe2c6');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='#c9a24b';x.lineWidth=Math.max(4,h*0.04);x.strokeRect(h*0.06,h*0.06,w-h*0.12,h-h*0.12);x.lineWidth=2;x.strokeRect(h*0.12,h*0.12,w-h*0.24,h-h*0.24);
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#3b2c48';
    textFit(x,l1,w/2,h*(l2?0.38:0.5),w*0.82,'700 {s}px "Playfair Display",Georgia,serif',h*0.3);
    if(l2){x.fillStyle='#8a6b22';textFit(x,l2,w/2,h*0.72,w*0.8,'600 {s}px "Playfair Display",Georgia,serif',h*0.2);}
  });
}

/* ------------------------------------------------------------- sebar objek */
function scatter(rng,n,accept,tries){const out=[];for(let i=0;i<(tries||n*14)&&out.length<n;i++){const o=accept(rng);if(o)out.push(o);}return out;}
function addTrees(S,list){
  const trunkG=new THREE.CylinderGeometry(0.18,0.28,1.6,6).translate(0,0.8,0);
  const cone1=new THREE.ConeGeometry(1.5,2.6,7).translate(0,2.6,0),cone2=new THREE.ConeGeometry(1.1,2.2,7).translate(0,3.9,0),round=new THREE.IcosahedronGeometry(1.6,0).translate(0,3.0,0);
  const fm=mat(0xffffff);
  W.inst(S,trunkG,mat('#7a5233'),list,(t,d)=>{d.position.set(t.x,t.h,t.z);d.scale.setScalar(t.s);d.rotation.y=t.ry;});
  const pines=list.filter(t=>t.type===0),rounds=list.filter(t=>t.type===1),blos=list.filter(t=>t.type===2);
  const pc=(t,d,im,i,c)=>{d.position.set(t.x,t.h,t.z);d.scale.setScalar(t.s);d.rotation.y=t.ry;im.setColorAt(i,c.setHSL(0.36+t.v*0.05,0.45,0.28+t.v*0.1));};
  W.inst(S,cone1,fm,pines,pc);W.inst(S,cone2,fm,pines,pc);
  W.inst(S,round,fm,rounds,(t,d,im,i,c)=>{d.position.set(t.x,t.h,t.z);d.scale.set(t.s,t.s*0.9,t.s);d.rotation.y=t.ry;im.setColorAt(i,c.setHSL(0.27+t.v*0.07,0.5,0.38+t.v*0.1));});
  W.inst(S,round,fm.clone(),blos,(t,d,im,i,c)=>{d.position.set(t.x,t.h,t.z);d.scale.set(t.s*1.05,t.s*0.9,t.s*1.05);d.rotation.y=t.ry;im.setColorAt(i,c.setHSL(0.94+t.v*0.04,0.62,0.78+t.v*0.08));});
  const shGeo=new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2);
  W.inst(S,shGeo,new THREE.MeshBasicMaterial({map:W.tex.blob,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),list,(t,d)=>{d.position.set(t.x+0.4,t.h+0.1,t.z+0.3);d.scale.setScalar(t.s*(t.type?1.9:1.7));});
  list.forEach(t=>W.addCircle(S,t.x,t.z,0.5*t.s));
}
function makeTrees(S,rng,n,accept,blossomChance){
  return scatter(rng,n,()=>{const a=rng()*6.283,r=Math.sqrt(rng())*S.treeR+S.treeR0,x=S.treeCx+Math.cos(a)*r,z=S.treeCz+Math.sin(a)*r*(S.treeAsp||1);
    if(!accept(x,z))return null;const h=S.H(x,z);if(Math.abs(S.H(x+1.5,z)-h)>1.6||Math.abs(S.H(x,z+1.5)-h)>1.6)return null;
    const r2=rng();return{x,z,h,s:0.8+rng()*0.8,type:r2<(blossomChance||0.14)?2:(r2<0.62?0:1),v:rng(),ry:rng()*6.28};},n*20);
}
const FC=['#ff8fb0','#ffd84d','#ffffff','#c9a5ff','#ffae5c','#8fd8ff','#f7b8c9'];
function addFlowers(S,list){
  W.inst(S,new THREE.ConeGeometry(0.1,0.5,4).translate(0,0.25,0),mat('#3f8f3f'),list,(f,d)=>{d.position.set(f.x,f.h,f.z);d.scale.setScalar(f.s);});
  W.inst(S,new THREE.IcosahedronGeometry(0.17,0).translate(0,0.55,0),mat(0xffffff),list,(f,d,im,i,c)=>{d.position.set(f.x,f.h,f.z);d.scale.setScalar(f.s);im.setColorAt(i,c.set(FC[Math.floor(f.c*FC.length)]));});
}
function makeFlowers(S,rng,n,accept){return scatter(rng,n,()=>{const x=S.flowCx+(rng()-0.5)*S.flowW,z=S.flowCz+(rng()-0.5)*S.flowD;if(!accept(x,z))return null;const h=S.H(x,z);if(h>7||h<-0.2)return null;return{x,z,h,c:rng(),s:0.7+rng()*0.7};},n*10);}
function addRocks(S,list){
  W.inst(S,new THREE.DodecahedronGeometry(1,0),mat('#aaa8a0'),list,(k,d,im,i,c)=>{d.position.set(k.x,k.h+0.2*k.s,k.z);d.scale.set(k.s,k.s*0.7,k.s);d.rotation.y=k.ry;im.setColorAt(i,c.setHSL(0.1,0.04,0.5+((i*37)%10)/60));});
  list.forEach(k=>W.addCircle(S,k.x,k.z,0.85*k.s,0.75*k.s));   /* semua batu padat; bisa dipijak (lompat ke atasnya) */
}

/* ----------------------------------------------------------------- prop */
function lamp(S,x,z,opt){
  opt=opt||{};const h=S.H(x,z),g=new THREE.Group();g.position.set(x,h,z);S.g.add(g);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.1,3.2,6),mat('#4a3f4f'));pole.position.y=1.6;g.add(pole);
  const arm=box(g,0.7,0.07,0.07,mat('#4a3f4f'),0.3,3.15,0);
  const em=new THREE.MeshPhongMaterial({color:0xffe6a8,emissive:0xffb84a,emissiveIntensity:0.2,flatShading:true});
  const lan=new THREE.Mesh(new THREE.OctahedronGeometry(0.22,0),em);lan.scale.y=1.4;lan.position.set(0.6,2.85,0);g.add(lan);S.emis.push({m:em,base:1.2});
  W.glow(S,x+0.6,h+2.85,z,0xffc66a,opt.size||3.2,{base:0.9,flick:7});
  W.addCircle(S,x,z,0.2);
}
function bunting(S,a,b,n,sag,pal){
  pal=pal||['#f7b8c9','#fbf6ec','#8fb894','#e8cd82','#c9d9f2'];
  const pos=[],col=[],c=new THREE.Color();
  const P=t=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)-sag*4*t*(1-t),z:lerp(a.z,b.z,t)});
  const rope=[];for(let i=0;i<=24;i++){const p=P(i/24);rope.push(new THREE.Vector3(p.x,p.y,p.z));}
  S.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rope),new THREE.LineBasicMaterial({color:0x6a5a4a})));
  for(let i=0;i<n;i++){const t0=(i+0.15)/n,t1=(i+0.85)/n,p0=P(t0),p1=P(t1),pm=P((t0+t1)/2);
    pos.push(p0.x,p0.y,p0.z,p1.x,p1.y,p1.z,pm.x,pm.y-0.55,pm.z);c.set(pal[i%pal.length]);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  S.g.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
}
function post(S,x,z,h,col){const y=S.H(x,z);const m=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,h,6),mat(col||'#7a5233'));m.position.set(x,y+h/2,z);S.g.add(m);W.addCircle(S,x,z,0.25);return y+h;}
function fence(S,x1,z1,x2,z2,o){
  o=o||{};const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,rot=Math.atan2(-uz,ux),n=Math.max(2,Math.round(L/1.1));
  const list=[];for(let i=0;i<=n;i++){const x=x1+ux*L*i/n,z=z1+uz*L*i/n;list.push({x,z,h:S.H(x,z)});}
  const col=o.color||'#f4efe4';
  W.inst(S,new THREE.BoxGeometry(0.16,o.h||1.1,0.1).translate(0,(o.h||1.1)/2,0),mat(col),list,(p,d)=>{d.position.set(p.x,p.h,p.z);d.rotation.y=rot;});
  const mx=(x1+x2)/2,mz=(z1+z2)/2,my=S.H(mx,mz);
  [0.35,0.8].forEach(hh=>{const r=new THREE.Mesh(new THREE.BoxGeometry(L,0.07,0.06),mat(col));r.position.set(mx,my+hh*(o.h||1.1)/1.1,mz);r.rotation.y=rot;S.g.add(r);});
  if(o.collide!==false)return W.addOBB(S,mx,mz,L/2,0.2,rot,true);
}
function stoneBase(parent,w,d,m,x,y,z){return box(parent,w,0.3,d,m,x,y,z);}
function cloth(S,x,z,w,d,h,col,col2){
  const g=new THREE.Group();g.position.set(x,S.H(x,z),z);S.g.add(g);
  box(g,w,0.1,d,mat('#8a6a4a'),0,h+0.03,0);
  const c=new THREE.Mesh(new THREE.BoxGeometry(w+0.1,h*0.96,d+0.1),mat(col));c.position.y=h*0.48;g.add(c);
  box(g,w+0.2,0.12,d+0.2,mat(col2||'#e8cd82'),0,h*0.95,0);
  return g;
}
function houseBox(S,x,z,w,d,hgt,rot,wall,roof){
  const g=new THREE.Group();g.position.set(x,S.H(x,z),z);g.rotation.y=rot;S.g.add(g);
  box(g,w,hgt,d,mat(wall),0,hgt/2,0);box(g,w+0.2,0.4,d+0.2,mat('#a59d8f'),0,0.2,0);
  const rg=new THREE.ConeGeometry(1,1,4,1);rg.rotateY(Math.PI/4);const rf=new THREE.Mesh(rg,mat(roof));rf.scale.set(w*0.78,2.4,d*0.78);rf.position.y=hgt+1.2;g.add(rf);
  box(g,1.1,2.1,0.12,mat('#8a5a3a'),0,1.05,d/2+0.02);
  const gl=new THREE.MeshBasicMaterial({color:0xa9dcf5});S.winMats.push(gl);box(g,1.0,0.9,0.1,gl,w*0.28,hgt*0.62,d/2+0.03);box(g,1.0,0.9,0.1,gl,-w*0.28,hgt*0.62,d/2+0.03);
  const c=Math.cos(rot),s=Math.sin(rot);W.addOBB(S,x,z,w/2,d/2,rot,true);
  return g;
}
/* model kursi (lokal: +z = arah hadap duduk, sandaran di -z). Empat kaki di sudut + dudukan tipis + sandaran hanya di atas pinggang:
   tidak ada bagian kursi yang melintang di tengah, jadi sprite orang yang duduk (bidang datar) tidak "ditembus" kaki/dudukan kursi. Permukaan duduk di y=0.6. */
function chairMesh(g){
  const wd=mat('#e9dfc8'),lg=mat('#8a6a4a');
  box(g,0.56,0.07,0.52,wd,0,0.565,0.02);
  [[-0.24,-0.2],[0.24,-0.2],[-0.24,0.24],[0.24,0.24]].forEach(p=>box(g,0.06,0.53,0.06,lg,p[0],0.265,p[1]));
  [-0.25,0.25].forEach(x=>box(g,0.05,0.58,0.05,lg,x,0.89,-0.25));
  box(g,0.56,0.15,0.05,wd,0,1.1,-0.25);box(g,0.5,0.1,0.04,wd,0,0.84,-0.25);
}
/* lampu gantung: batang dari langit-langit (topY) turun ke cincin emas berbulb. Koordinat lokal parent. */
function chandelier(parent,x,y,z,topY){
  const gd=mat('#d9b95a'),g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
  box(g,0.05,topY-y,0.05,gd,0,(topY-y)/2,0);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.05,6,14).rotateX(Math.PI/2),gd);g.add(ring);
  const bm=new THREE.MeshBasicMaterial({color:0xfff0c4});
  for(let i=0;i<8;i++){const a=i*Math.PI/4,b=new THREE.Mesh(new THREE.SphereGeometry(0.1,6,5),bm);b.position.set(Math.cos(a)*0.55,0.08,Math.sin(a)*0.55);g.add(b);
    const c=new THREE.Mesh(new THREE.OctahedronGeometry(0.09,0),new THREE.MeshBasicMaterial({color:0xfff6dc,transparent:true,opacity:0.8}));c.scale.y=2;c.position.set(Math.cos(a)*0.55,-0.25,Math.sin(a)*0.55);g.add(c);}
  const gl=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),new THREE.MeshBasicMaterial({color:0xffe9b0,transparent:true,opacity:0.85}));gl.position.y=0.05;g.add(gl);
  return g;
}
/* kain langit-langit: bidang miring dari tepi (x0,y0) ke bubungan (x1,y1) sepanjang z0..z1; garis kain bergantian */
function ceilingQuad(parent,x0,y0,x1,y1,z0,z1,m){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([x0,y0,z0,x1,y1,z0,x1,y1,z1,x0,y0,z1]),3));
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);
  const me=new THREE.Mesh(g,m);parent.add(me);return me;
}
function ceilingCloth(tone){
  const t=W.canvasTex(256,64,(x,w,h)=>{x.fillStyle=tone||'#fbf6ec';x.fillRect(0,0,w,h);for(let i=0;i<16;i++){x.fillStyle=i%2?'rgba(201,162,75,.18)':'rgba(255,255,255,.35)';x.fillRect(i*16,0,16,h);}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,1);
  return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,fog:true});
}
/* kursi yang bisa diduduki. id harus tetap (dipakai server agar satu kursi tak diduduki dua orang). fx,fz = arah hadap saat duduk. */
function addSeat(S,key,x,z,fx,fz){
  const seat={id:S.id+':'+key,x,z,y:S.H(x,z),fx,fz};
  (S.seats||(S.seats=[])).push(seat);
  W.addCircle(S,x,z,0.32,0.6).seat=seat;   /* kursi padat (dudukan setinggi 0,6 bisa dipijak); pemain yang duduk di kursi ini tidak ditolak keluar */
  S.interacts.push({x,z,r:1.25,seat,label:()=>W.seatOcc.has(seat.id)?'Kursi sedang dipakai':'Duduk',enabled:()=>!W.seat,act:()=>W.sit(seat)});
  return seat;
}
function umbrellaTable(S,x,z,col){
  const g=cloth(S,x,z,2.2,1.2,1.0,col||'#fbf6ec','#c9a24b');W.addOBB(S,x,z,1.15,0.65,0,true,1.08);return g;   /* permukaan meja = 1.08, bisa dipijak */
}
function dishes(S,x,z,w,n){
  const list=[];for(let i=0;i<n;i++)list.push({x:x+(i/(n-1)-0.5)*w*0.9,z:z+((i%2)-0.5)*0.4,y:S.H(x,z)+1.1,c:i});
  const pal=['#e8a24a','#c0583c','#f4d36a','#7aa05c','#e9e1cf','#d98a9a'];
  W.inst(S,new THREE.CylinderGeometry(0.2,0.24,0.14,8),mat(0xffffff),list,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);im.setColorAt(i,c.set(pal[p.c%pal.length]));});
}
function water(S,cx,cz,r,y,col){
  const m=new THREE.MeshPhongMaterial({color:col||0x4aa0d8,emissive:0x0a3258,transparent:true,opacity:0.72,shininess:10,specular:0x335577,flatShading:true,side:THREE.DoubleSide,depthWrite:false});
  const mesh=new THREE.Mesh(new THREE.CircleGeometry(r,36).rotateX(-Math.PI/2),m);mesh.position.set(cx,y,cz);mesh.renderOrder=3;S.g.add(mesh);
  S.ups.push((dt,S0)=>{m.opacity=0.7+0.04*Math.sin(S0.t*1.5);});return mesh;
}
function rosebush(S,x,z,s,col){
  const g=new THREE.Group();g.position.set(x,S.H(x,z),z);S.g.add(g);
  const b=new THREE.Mesh(new THREE.IcosahedronGeometry(0.7*s,0),mat('#4f8a56'));b.position.y=0.5*s;g.add(b);
  for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.16*s,0),mat(col||'#f08aa6'));const a=i*1.26;f.position.set(Math.cos(a)*0.5*s,0.65*s+((i*13)%5)*0.05,Math.sin(a)*0.5*s);g.add(f);}
  W.addCircle(S,x,z,0.5*s);   /* semak mawar padat */
  return g;
}
/* gerbang bunga lengkung (dipakai taman, halaman, gapura) */
function flowerArch(S,x,z,rot,w,h,opt){
  opt=opt||{};const g=new THREE.Group();g.position.set(x,S.H(x,z),z);g.rotation.y=rot;S.g.add(g);
  const gold=GOLD(),wood=lit('#fbf6ec');
  box(g,0.3,h,0.3,wood,-w/2,h/2,0);box(g,0.3,h,0.3,wood,w/2,h/2,0);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(w/2,0.16,6,18,Math.PI),gold);arc.position.y=h;g.add(arc);
  const fl=[],pal=opt.pal||['#f7b8c9','#fbf6ec','#f08aa6','#9fc8a2','#fff2c4'];
  for(let i=0;i<22;i++){const a=Math.PI*i/21;fl.push({x:Math.cos(a)*w/2,y:h+Math.sin(a)*w/2,z:((i*7)%5-2)*0.05,c:i});}
  for(let i=0;i<8;i++){fl.push({x:-w/2+((i%2)*0.12),y:0.6+i*(h/8),z:0.1,c:i+3});fl.push({x:w/2-((i%2)*0.12),y:0.6+i*(h/8),z:0.1,c:i+5});}
  W.inst({g,glows:[]},new THREE.IcosahedronGeometry(0.2,0),mat(0xffffff,{emissive:'#554a4a'}),fl,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);d.scale.setScalar(0.8+((p.c*37)%5)/10);im.setColorAt(i,c.set(pal[p.c%pal.length]));});
  [-1,1].forEach(sg=>W.addCircle(S,x+sg*(w/2)*Math.cos(rot),z-sg*(w/2)*Math.sin(rot),0.22));   /* tiang gerbang bunga padat */
  return g;
}

/* =======================================================================
   HOTEL BINTANG LIMA — satu scene: lobi + Grand Ballroom
   Ruang pria (kiri, x<0) dan ruang wanita (kanan, x>0) dipisah sekat berukir di tengah.
   Panggung pelaminan di ujung utara: mempelai pria di sisi pria, mempelai wanita di sisi wanita.
   ======================================================================= */
const GOLD=()=>mat('#d9b95a',{emissive:'#40320c',shininess:50,specular:0x66481a});
const flo=c=>mat(c,{emissive:'#554a4a'});
const lit=(c,o)=>mat(c,Object.assign({emissive:'#37322a'},o||{}));
const HX={ivory:'#fbf6ec',champ:'#efe3c8',gold:'#d9b95a',goldD:'#a9822f',marble:'#f1e9d8',
  em:'#1f5a4a',emL:'#2f7a64',rose:'#a8486a',roseL:'#c9688a',navy:'#1c2547',ink:'#2b2236'};
const isDay=()=>{const h=W.eventHour;return h>=6.5&&h<16.9;};
const hotelName=()=>(CFG.hotel&&CFG.hotel.nama)||((W.EV&&W.EV.main&&W.EV.main.tempat)||'The Royal Aurelia Hotel');
const hotelRoom=()=>(CFG.hotel&&CFG.hotel.ruang)||'Grand Ballroom';

/* ---------------------------------------------------------------- tekstur */
function marbleTex(){
  const t=canvasTex(512,512,(x,w,h)=>{
    const r=mulberry32(11),T=256;
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const lite=(i+j)%2===0,x0=i*T,y0=j*T;
      const g=x.createLinearGradient(x0,y0,x0+T,y0+T);g.addColorStop(0,lite?'#f7f0e1':'#ebdcbc');g.addColorStop(1,lite?'#eee3cb':'#dfcea8');x.fillStyle=g;x.fillRect(x0,y0,T,T);
      for(let k=0;k<6;k++){x.strokeStyle='rgba('+(lite?'150,130,95':'120,98,62')+','+(0.1+r()*0.12)+')';x.lineWidth=0.6+r()*1.6;x.beginPath();
        let px=x0+r()*T,py=y0+r()*T;x.moveTo(px,py);for(let s=0;s<4;s++){px+=(r()-0.5)*110;py+=(r()-0.5)*110;x.quadraticCurveTo(px+(r()-0.5)*60,py+(r()-0.5)*60,px,py);}x.stroke();}
      /* kilap lembut di tengah tiap ubin */
      const rg=x.createRadialGradient(x0+T/2,y0+T/2,0,x0+T/2,y0+T/2,T*0.62);rg.addColorStop(0,'rgba(255,255,255,.28)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(x0,y0,T,T);
    }
    x.strokeStyle='rgba(168,140,84,.75)';x.lineWidth=2.4;x.strokeRect(1,1,w-2,h-2);x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke();
    /* berlian emas kecil di tiap persilangan */
    x.fillStyle='#d9b95a';[[0,0],[w/2,0],[w,0],[0,h/2],[w/2,h/2],[w,h/2],[0,h],[w/2,h],[w,h]].forEach(p=>{x.save();x.translate(p[0],p[1]);x.rotate(Math.PI/4);x.fillRect(-7,-7,14,14);x.restore();});
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;if(W.renderer&&W.renderer.capabilities)t.anisotropy=Math.min(8,W.renderer.capabilities.getMaxAnisotropy());return t;
}
function medallionTex(){
  return canvasTex(1024,1024,(x,w,h)=>{
    const c=w/2;x.translate(c,c);
    const ring=(r0,r1,col)=>{x.fillStyle=col;x.beginPath();x.arc(0,0,r1,0,6.2832);x.arc(0,0,r0,0,6.2832,true);x.fill();};
    ring(0,500,'#1f1a22');ring(0,488,'#e9dcc0');ring(300,488,'#2b2230');
    for(let i=0;i<48;i++){x.save();x.rotate(i*Math.PI/24);x.fillStyle='#d9b95a';x.beginPath();x.moveTo(0,-478);x.lineTo(9,-452);x.lineTo(0,-426);x.lineTo(-9,-452);x.closePath();x.fill();x.restore();}
    [494,296,276,200].forEach((r,i)=>{x.strokeStyle='#d9b95a';x.lineWidth=i===0?7:4;x.beginPath();x.arc(0,0,r,0,6.2832);x.stroke();});
    for(let i=0;i<16;i++){x.save();x.rotate(i*Math.PI/8);x.fillStyle=i%2?'#f4ead2':'#d9b95a';x.beginPath();x.moveTo(0,-270);x.lineTo(34,-170);x.lineTo(0,-110);x.lineTo(-34,-170);x.closePath();x.fill();x.strokeStyle='#8a6b22';x.lineWidth=2;x.stroke();x.restore();}
    ring(0,110,'#2b2230');x.strokeStyle='#d9b95a';x.lineWidth=5;x.beginPath();x.arc(0,0,106,0,6.2832);x.stroke();
    x.fillStyle='#d9b95a';for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);x.beginPath();x.ellipse(0,-62,13,34,0,0,6.2832);x.fill();x.restore();}
  });
}
function ceilingTex(){
  const t=canvasTex(512,512,(x,w,h)=>{
    x.fillStyle='#f7f0df';x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#f1e6ca');g.addColorStop(1,'#e8dab8');x.fillStyle=g;x.fillRect(26,26,w-52,h-52);
    x.strokeStyle='#d9b95a';x.lineWidth=5;x.strokeRect(26,26,w-52,h-52);x.lineWidth=2;x.strokeRect(46,46,w-92,h-92);
    x.fillStyle='#d9b95a';[[26,26],[w-26,26],[26,h-26],[w-26,h-26]].forEach(p=>{x.beginPath();x.arc(p[0],p[1],12,0,6.2832);x.fill();});
    x.save();x.translate(w/2,h/2);for(let i=0;i<12;i++){x.rotate(Math.PI/6);x.fillStyle='rgba(201,162,75,.45)';x.beginPath();x.ellipse(0,-58,12,34,0,0,6.2832);x.fill();}x.restore();
    x.fillStyle='#d9b95a';x.beginPath();x.arc(w/2,h/2,13,0,6.2832);x.fill();
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function damaskTex(base,line){
  const t=canvasTex(256,256,(x,w,h)=>{
    x.fillStyle=base;x.fillRect(0,0,w,h);
    x.strokeStyle=line;x.fillStyle=line;x.lineWidth=2;
    const motif=(cx,cy)=>{x.save();x.translate(cx,cy);x.beginPath();x.moveTo(0,-46);x.bezierCurveTo(28,-26,28,-4,0,8);x.bezierCurveTo(-28,-4,-28,-26,0,-46);x.stroke();
      x.beginPath();x.moveTo(0,8);x.bezierCurveTo(22,20,22,38,0,52);x.bezierCurveTo(-22,38,-22,20,0,8);x.stroke();x.beginPath();x.arc(0,-18,5,0,6.2832);x.fill();x.restore();};
    motif(64,64);motif(192,192);motif(192,-64);motif(64,192);motif(-64,64);motif(64,-64);motif(192,64+0);
    x.globalAlpha=0.5;x.beginPath();x.arc(128,128,6,0,6.2832);x.fill();x.beginPath();x.arc(0,0,6,0,6.2832);x.fill();x.beginPath();x.arc(256,0,6,0,6.2832);x.fill();x.beginPath();x.arc(0,256,6,0,6.2832);x.fill();x.beginPath();x.arc(256,256,6,0,6.2832);x.fill();x.globalAlpha=1;
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function pleatTex(c0,c1){
  const t=canvasTex(128,256,(x,w,h)=>{
    const n=8;for(let i=0;i<n;i++){const g=x.createLinearGradient(i*w/n,0,(i+1)*w/n,0);g.addColorStop(0,c0);g.addColorStop(0.5,c1);g.addColorStop(1,c0);x.fillStyle=g;x.fillRect(i*w/n,0,w/n+1,h);}
    const v=x.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,.25)');v.addColorStop(0.3,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=v;x.fillRect(0,0,w,h);
  });return t;
}
/* pemandangan kota malam di balik jendela lengkung (alpha di luar lengkungan) */
function cityTex(seed,warm){
  const day=isDay();
  return canvasTex(256,512,(x,w,h)=>{
    const r=mulberry32(seed),rad=w/2;
    x.save();x.beginPath();x.moveTo(0,h);x.lineTo(0,rad);x.arc(rad,rad,rad,Math.PI,0);x.lineTo(w,h);x.closePath();x.clip();
    const g=x.createLinearGradient(0,0,0,h);
    if(day){g.addColorStop(0,'#4f9be0');g.addColorStop(0.5,'#8fc8f0');g.addColorStop(0.8,'#d7ecf8');g.addColorStop(1,'#f8efd8');}
    else{g.addColorStop(0,'#070b24');g.addColorStop(0.45,'#1f2a5e');g.addColorStop(0.72,warm?'#b2587a':'#8a5a9a');g.addColorStop(0.88,'#f0a077');g.addColorStop(1,'#f7c98e');}
    x.fillStyle=g;x.fillRect(0,0,w,h);
    if(day){for(let i=0;i<5;i++){const cx=r()*w,cy=h*(0.12+r()*0.32);x.fillStyle='rgba(255,255,255,.85)';[[0,0,26],[22,6,20],[-22,8,18],[8,12,22]].forEach(c=>{x.beginPath();x.arc(cx+c[0],cy+c[1],c[2],0,6.2832);x.fill();});}}
    else for(let i=0;i<46;i++){x.fillStyle='rgba(255,255,255,'+(0.3+r()*0.6)+')';x.fillRect(r()*w,r()*h*0.5,1.4,1.4);}
    const mg=x.createRadialGradient(w*0.72,h*0.16,0,w*0.72,h*0.16,day?46:34);
    if(day){mg.addColorStop(0,'rgba(255,252,230,1)');mg.addColorStop(0.35,'rgba(255,244,200,.6)');mg.addColorStop(1,'rgba(255,244,200,0)');}
    else{mg.addColorStop(0,'rgba(255,248,224,1)');mg.addColorStop(0.3,'rgba(255,240,200,.55)');mg.addColorStop(1,'rgba(255,240,200,0)');}
    x.fillStyle=mg;x.fillRect(0,0,w,h);
    const cols=day?[['#b4c6dc'],['#8da3c0'],['#5f7798']]:[['#33356e'],['#1a1d44'],['#0d0f26']];
    [[0.55,0,0.6],[0.7,1,0.8],[0.85,2,1]].forEach((L,li)=>{
      let px=-10;while(px<w+10){const bw=22+r()*34,bh=h*(0.18+r()*0.4)*(L[2]);
        x.fillStyle=cols[L[1]][0];const by=h-bh*(0.55+L[0]*0.5);x.fillRect(px,by,bw,h-by);
        if(r()<0.3){x.fillRect(px+bw*0.45,by-18-r()*26,3,30);if(!day&&li===2){x.fillStyle='#ff4a4a';x.fillRect(px+bw*0.45-1,by-44,5,5);}}
        for(let wy=by+8;wy<h-6;wy+=9)for(let wx=px+4;wx<px+bw-4;wx+=8){if(r()<(li===0?0.25:0.5)){x.fillStyle=day?'rgba(230,243,255,'+(0.35+r()*0.4)+')':(r()<0.8?'rgba(255,214,130,'+(0.5+r()*0.5)+')':'rgba(190,225,255,.8)');x.fillRect(wx,wy,3.4,4.6);}}
        px+=bw+2+r()*6;}
    });
    x.restore();
  });
}
function latticeTex(){
  return canvasTex(256,512,(x,w,h)=>{
    x.fillStyle='#f6edd8';x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(201,162,75,.18)');g.addColorStop(0.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(201,162,75,.18)');x.fillStyle=g;x.fillRect(0,0,w,h);
    const cols=2,rows=5,cw=w/cols,ch=h/rows;
    const star=(cx,cy,R,r,n,fill)=>{x.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,rr=i%2?r:R;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}x.closePath();};
    x.globalCompositeOperation='destination-out';
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){star(cw*(i+0.5),ch*(j+0.5),cw*0.42,cw*0.24,8);x.fill();}
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){x.beginPath();x.arc(i*cw,j*ch,cw*0.17,0,6.2832);x.fill();}
    x.globalCompositeOperation='source-over';
    x.strokeStyle='#c9a24b';x.lineWidth=3;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){star(cw*(i+0.5),ch*(j+0.5),cw*0.42,cw*0.24,8);x.stroke();}
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){x.beginPath();x.arc(i*cw,j*ch,cw*0.17,0,6.2832);x.stroke();}
    x.lineWidth=12;x.strokeStyle='#d9b95a';x.strokeRect(0,0,w,h);
  });
}
function mirrorTex(){
  return canvasTex(256,384,(x,w,h)=>{
    const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#fbf3e0');g.addColorStop(0.35,'#d9e3ea');g.addColorStop(0.5,'#f3f8fb');g.addColorStop(0.7,'#cfdbe3');g.addColorStop(1,'#efe4cc');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=14;x.beginPath();x.moveTo(30,h);x.lineTo(w*0.8,0);x.stroke();x.lineWidth=5;x.beginPath();x.moveTo(70,h);x.lineTo(w*0.95,40);x.stroke();
  });
}
/* sketsa luar hotel di balik kaca depan: jalan masuk, pohon palem, lampu taman, langit senja */
function facadeTex(){
  const day=isDay();
  return canvasTex(2048,360,(x,w,h)=>{
    const r=mulberry32(5);
    const g=x.createLinearGradient(0,0,0,h);
    if(day){g.addColorStop(0,'#4f9be0');g.addColorStop(0.55,'#9fd0f2');g.addColorStop(0.86,'#e6f2f8');g.addColorStop(1,'#8c8a7a');}
    else{g.addColorStop(0,'#0a0e2c');g.addColorStop(0.5,'#232b63');g.addColorStop(0.78,'#a0587c');g.addColorStop(0.93,'#f0a67a');g.addColorStop(1,'#31233a');}
    x.fillStyle=g;x.fillRect(0,0,w,h);
    if(day){for(let i=0;i<9;i++){const cx=r()*w,cy=h*(0.1+r()*0.35);x.fillStyle='rgba(255,255,255,.85)';[[0,0,40],[40,8,30],[-40,10,28],[14,18,34]].forEach(c=>{x.beginPath();x.arc(cx+c[0],cy+c[1],c[2],0,6.2832);x.fill();});}}
    else for(let i=0;i<120;i++){x.fillStyle='rgba(255,255,255,'+(0.3+r()*0.6)+')';x.fillRect(r()*w,r()*h*0.5,1.6,1.6);}
    let px=0;while(px<w){const bw=30+r()*70,bh=h*(0.22+r()*0.3);x.fillStyle=day?'#9db3cc':'#161a40';x.fillRect(px,h*0.86-bh,bw,bh);
      for(let wy=h*0.86-bh+8;wy<h*0.84;wy+=11)for(let wx=px+5;wx<px+bw-5;wx+=9)if(r()<0.4){x.fillStyle=day?'rgba(235,246,255,'+(0.4+r()*0.4)+')':'rgba(255,215,135,'+(0.4+r()*0.5)+')';x.fillRect(wx,wy,4,6);}px+=bw+r()*10;}
    const pg=x.createLinearGradient(0,h*0.86,0,h);if(day){pg.addColorStop(0,'#b9b5a6');pg.addColorStop(1,'#7e7b6e');}else{pg.addColorStop(0,'#3a2c42');pg.addColorStop(1,'#16111f');}x.fillStyle=pg;x.fillRect(0,h*0.86,w,h*0.14);
    const palm=(cx,s)=>{x.fillStyle=day?'#2f5a34':'#0a0814';x.beginPath();x.moveTo(cx-4*s,h*0.9);x.quadraticCurveTo(cx+6*s,h*0.6,cx+2*s,h*0.4);x.lineTo(cx+8*s,h*0.4);x.quadraticCurveTo(cx+14*s,h*0.62,cx+6*s,h*0.9);x.fill();
      for(let i=0;i<8;i++){const a=i*Math.PI/4+0.2;x.save();x.translate(cx+5*s,h*0.4);x.rotate(a);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(26*s,-24*s,64*s,6*s);x.quadraticCurveTo(30*s,-8*s,0,4*s);x.fill();x.restore();}};
    for(let i=0;i<22;i++)palm(40+i*95+r()*30,0.9+r()*0.6);
    if(!day)for(let i=0;i<64;i++){const lx=20+i*32,ly=h*0.9;const lg=x.createRadialGradient(lx,ly,0,lx,ly,18);lg.addColorStop(0,'rgba(255,225,160,1)');lg.addColorStop(0.3,'rgba(255,210,130,.5)');lg.addColorStop(1,'rgba(255,210,130,0)');x.fillStyle=lg;x.fillRect(lx-18,ly-18,36,36);}
  });
}
function backdropTex(){
  const nP=(CFG.pria.panggilan||'A'),nW=(CFG.wanita.panggilan||'B');
  return canvasTex(2048,600,(x,w,h)=>{
    const r=mulberry32(21);
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fbf4e4');g.addColorStop(1,'#efdfc4');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(201,162,75,.08)';for(let i=0;i<40;i++)x.fillRect(i*52,0,26,h);
    const bloom=(cx,cy,rad,pal,n)=>{for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r())*rad,px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d*0.95,s=10+r()*20;
      x.fillStyle=pal[Math.floor(r()*pal.length)];x.beginPath();x.arc(px,py,s,0,6.2832);x.fill();x.fillStyle='rgba(255,255,255,.28)';x.beginPath();x.arc(px-s*0.25,py-s*0.3,s*0.45,0,6.2832);x.fill();}};
    const archPath=(cx,wd)=>{x.beginPath();x.moveTo(cx-wd/2,h);x.lineTo(cx-wd/2,h*0.42);x.arc(cx,h*0.42,wd/2,Math.PI,0);x.lineTo(cx+wd/2,h);x.closePath();};
    /* lengkung kiri (sisi pria: putih, hijau, emas) dan kanan (sisi wanita: blush, merah muda, krem) */
    [[512,['#ffffff','#f4f1e6','#cfe3d3','#8fc2a0','#e8cd82','#f7f2df','#4f8a6a']],[1536,['#ffffff','#fbd5df','#f7b8c9','#f08aa6','#fff2c4','#f6e0d2','#e9a3b5']]].forEach(a=>{
      archPath(a[0],700);x.fillStyle='#e7d9bf';x.fill();x.save();archPath(a[0],700);x.clip();bloom(a[0],h*0.52,420,a[1],520);x.restore();
      archPath(a[0],700);x.strokeStyle='#d9b95a';x.lineWidth=12;x.stroke();archPath(a[0],660);x.lineWidth=4;x.stroke();});
    /* tengah: medali monogram */
    const mg=x.createRadialGradient(1024,h*0.46,10,1024,h*0.46,230);mg.addColorStop(0,'#fffdf6');mg.addColorStop(1,'#f3e6c8');x.fillStyle=mg;x.beginPath();x.arc(1024,h*0.46,230,0,6.2832);x.fill();
    x.strokeStyle='#d9b95a';x.lineWidth=10;x.beginPath();x.arc(1024,h*0.46,230,0,6.2832);x.stroke();x.lineWidth=3;x.beginPath();x.arc(1024,h*0.46,206,0,6.2832);x.stroke();
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#3b2c48';
    x.font='italic 700 120px "Playfair Display",Georgia,serif';x.fillText(nP.charAt(0).toUpperCase(),950,h*0.43);x.fillText(nW.charAt(0).toUpperCase(),1100,h*0.5);
    x.fillStyle='#c9a24b';x.font='italic 600 70px "Playfair Display",Georgia,serif';x.fillText('&',1024,h*0.46);
    x.fillStyle='#3b2c48';x.font='italic 700 54px "Playfair Display",Georgia,serif';x.fillText(nP+' & '+nW,1024,h*0.46+290);
    x.fillStyle='#8a6b22';x.font='600 26px Poppins,sans-serif';x.fillText(W.EV.fmtTgl(W.EV.main).toUpperCase(),1024,h*0.46+345);
    /* tirai tepi */
    [[0,'#1f5a4a','#2f7a64'],[w-150,'#a8486a','#c9688a']].forEach(c=>{for(let i=0;i<6;i++){const gg=x.createLinearGradient(c[0]+i*25,0,c[0]+i*25+25,0);gg.addColorStop(0,c[1]);gg.addColorStop(0.5,c[2]);gg.addColorStop(1,c[1]);x.fillStyle=gg;x.fillRect(c[0]+i*25,0,26,h);}});
  });
}
function nameTex(w,h,l1,l2,o){
  o=o||{};
  return canvasTex(w,h,(x)=>{
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,o.c1||'#2b2236');g.addColorStop(1,o.c2||'#1a1424');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='#d9b95a';x.lineWidth=Math.max(4,h*0.05);x.strokeRect(h*0.07,h*0.07,w-h*0.14,h-h*0.14);x.lineWidth=2;x.strokeRect(h*0.14,h*0.14,w-h*0.28,h-h*0.28);
    x.textAlign='center';x.textBaseline='middle';x.fillStyle=o.fg||'#f4e3b0';
    textFit(x,l1,w/2,h*(l2?0.4:0.5),w*0.84,'700 {s}px "Playfair Display",Georgia,serif',h*0.32);
    if(l2){x.fillStyle=o.fg2||'#ffffff';textFit(x,l2,w/2,h*0.74,w*0.8,'500 {s}px Poppins,sans-serif',h*0.17);}
  });
}

/* ---------------------------------------------------------------- bangunan */
/* kandelir kristal: bagian logam dibuat langsung, kristalnya dikumpulkan ke daftar `cry` supaya satu InstancedMesh untuk semua kandelir */
function crystalChandelier(S,cry,x,y,z,s,ceilY){
  const gd=GOLD(),g=new THREE.Group();g.position.set(x,y,z);S.g.add(g);
  box(g,0.12*s,ceilY-y,0.12*s,gd,0,(ceilY-y)/2,0);
  const bm=new THREE.MeshBasicMaterial({color:0xfff0c4});
  const rings=[[1.0,0.9,10],[1.8,0.2,16],[2.7,-0.55,22]];
  rings.forEach((R,ri)=>{
    const rad=R[0]*s,yy=R[1]*s;
    const tor=new THREE.Mesh(new THREE.TorusGeometry(rad,0.07*s,6,24).rotateX(Math.PI/2),gd);tor.position.y=yy;g.add(tor);
    if(ri<2){const nxt=rings[ri+1],sp=new THREE.Mesh(new THREE.CylinderGeometry(0.05*s,0.05*s,Math.abs(nxt[1]-R[1])*s+0.2,5),gd);sp.position.y=yy-(R[1]-nxt[1])*s/2;g.add(sp);}
    for(let i=0;i<R[2];i++){const a=i*Math.PI*2/R[2];
      const b=new THREE.Mesh(new THREE.SphereGeometry(0.09*s,6,5),bm);b.position.set(Math.cos(a)*rad,yy+0.2*s,Math.sin(a)*rad);g.add(b);
      const n=(ri===2?3:2);for(let k=0;k<n;k++){if(W.quality()==='lo'&&(i+k)%2)continue;cry.push({x:x+Math.cos(a)*rad,y:y+yy-(0.25+k*0.34)*s,z:z+Math.sin(a)*rad,s:s*(0.9-k*0.12),c:(i+k)%3});}
    }
  });
  /* bola kristal besar di bawah */
  cry.push({x,y:y-1.5*s-0.4,z,s:s*3.0,c:0,big:true});
  W.glow(S,x,y,z,0xffe6a8,7.4*s,{base:0.95,flick:3});
  W.glow(S,x,y+0.9*s,z,0xfff4d8,4.4*s,{base:0.8,flick:5});
  return g;
}
function chiavari(g,seatCol){
  const gd=GOLD();
  box(g,0.56,0.08,0.52,mat(seatCol||'#fbf6ec'),0,0.58,0.02);
  [[-0.24,-0.2],[0.24,-0.2],[-0.24,0.24],[0.24,0.24]].forEach(p=>box(g,0.055,0.55,0.055,gd,p[0],0.275,p[1]));
  [-0.25,0.25].forEach(x=>box(g,0.05,0.6,0.05,gd,x,0.9,-0.25));
  box(g,0.56,0.06,0.05,gd,0,1.2,-0.25);box(g,0.5,0.05,0.04,gd,0,0.7,-0.25);
  [-0.12,0,0.12].forEach(x=>box(g,0.035,0.42,0.03,gd,x,0.95,-0.25));
}
/* meja bundar jamuan: taplak, kursi chiavari, centerpiece bunga + lilin. th = tema sisi */
function banquetTable(S,L,x,z,th,idx){
  const g=new THREE.Group();g.position.set(x,0,z);S.g.add(g);
  const cloth=lit(HX.ivory,{side:THREE.DoubleSide});
  const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,1.0,6),mat('#8a6a4a'));lg.position.y=0.5;g.add(lg);
  const sk=new THREE.Mesh(new THREE.CylinderGeometry(1.62,1.78,1.06,14,1,true),cloth);sk.position.y=0.53;g.add(sk);
  const tp=new THREE.Mesh(new THREE.CylinderGeometry(1.62,1.62,0.1,14),lit(HX.ivory));tp.position.y=1.06;g.add(tp);
  const rn=new THREE.Mesh(new THREE.CylinderGeometry(0.72,0.72,0.02,12),mat(th.dark));rn.position.y=1.12;g.add(rn);
  const rg=new THREE.Mesh(new THREE.TorusGeometry(1.3,0.025,4,22).rotateX(Math.PI/2),GOLD());rg.position.y=1.13;g.add(rg);
  for(let i=0;i<6;i++){const a=i*Math.PI/3+0.3;L.plates.push({x:x+Math.cos(a)*1.0,y:1.13,z:z+Math.sin(a)*1.0});}
  /* centerpiece: jambangan emas + bola bunga + lilin */
  const st=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.2,0.95,8),GOLD());st.position.y=1.6;g.add(st);
  const bw=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.12,0.3,8),GOLD());bw.position.y=2.15;g.add(bw);
  for(let i=0;i<9;i++){const a=i*0.7,rr=i===0?0:0.3,f=new THREE.Mesh(new THREE.IcosahedronGeometry(i===0?0.3:0.22,0),flo(th.flower[i%th.flower.length]));f.position.set(Math.cos(a)*rr,2.38+(i===0?0.12:((i*7)%3)*0.06),Math.sin(a)*rr);g.add(f);}
  for(let i=0;i<3;i++){const a=i*2.094+0.5,cn=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.28,5),mat('#fff6dc'));cn.position.set(Math.cos(a)*0.95,1.27,Math.sin(a)*0.95);g.add(cn);
    L.flames.push({x:x+Math.cos(a)*0.95,y:1.46,z:z+Math.sin(a)*0.95});}
  W.glow(S,x,2.4,z,0xffd9a0,2.6,{base:0.75,flick:6});
  for(let i=0;i<6;i++){const a=i*Math.PI/3+0.15;const ch=new THREE.Group();ch.position.set(Math.cos(a)*2.4,0,Math.sin(a)*2.4);ch.rotation.y=-a-Math.PI/2;g.add(ch);chiavari(ch,th.seat);
    addSeat(S,idx+'_'+i,x+Math.cos(a)*2.4,z+Math.sin(a)*2.4,-Math.cos(a),-Math.sin(a));}
  W.addCircle(S,x,z,1.75);   /* meja padat (bunga dan lilin di atasnya tidak bisa ditembus) */
  return g;
}
/* meja prasmanan panjang di sepanjang dinding (rot: orientasi sumbu panjang) */
function buffet(S,L,x,z,len,rot,th,tiers){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;S.g.add(g);
  const cl=lit(HX.ivory),gd=GOLD();
  box(g,len,1.1,1.5,cl,0,0.55,0);box(g,len+0.1,0.1,1.6,lit('#fffaf0'),0,1.12,0);box(g,len,0.18,1.52,mat(th.dark),0,0.14,0);box(g,len+0.2,0.05,1.7,gd,0,1.18,0);
  const n=Math.floor(len/2.2);
  for(let i=0;i<n;i++){
    const px=-len/2+(i+0.5)*len/n;
    if(i%2===0){   /* chafing dish emas berpenutup */
      const b=new THREE.Mesh(new THREE.BoxGeometry(1.25,0.3,0.8),gd);b.position.set(px,1.35,0.15);g.add(b);
      const dm=new THREE.Mesh(new THREE.SphereGeometry(0.46,10,6,0,6.2832,0,Math.PI/2),gd);dm.scale.set(1.3,0.8,0.85);dm.position.set(px,1.5,0.15);g.add(dm);
      const kn=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),gd);kn.position.set(px,1.9,0.15);g.add(kn);
    }else{        /* menara hidangan bertingkat */
      for(let k=0;k<3;k++){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.62-k*0.17,0.66-k*0.17,0.16,10),flo(th.flower[(k+i)%th.flower.length]));t.position.set(px,1.3+k*0.32,0.1);g.add(t);
        const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.64-k*0.17,0.64-k*0.17,0.03,10),gd);tr.position.set(px,1.39+k*0.32,0.1);g.add(tr);}
      const gl=new THREE.Mesh(new THREE.SphereGeometry(0.16,6,5),flo(th.flower[0]));gl.position.set(px,2.38,0.1);g.add(gl);
    }
    for(let k=0;k<3;k++){const d=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.24,0.06,8),mat(['#e8a24a','#c0583c','#f4d36a','#7aa05c'][(i+k)%4]));d.position.set(px+(k-1)*0.55,1.22,-0.5);g.add(d);}
  }
  /* karangan bunga di sisi depan */
  for(let i=0;i<Math.floor(len/1.3);i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.2,0),flo(th.flower[i%th.flower.length]));f.position.set(-len/2+0.6+i*1.3,1.18,0.82);g.add(f);}
  W.glow(S,x,2.6,z,0xffd9a0,3.4,{base:0.6,flick:5});
  const c=Math.abs(Math.cos(rot))>0.5;
  W.addOBB(S,x,z,c?len/2:0.85,c?0.85:len/2,0,true);
  return g;
}
function palm(S,L,x,z,s){
  const g=new THREE.Group();g.position.set(x,0,z);S.g.add(g);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(0.62*s,0.46*s,0.95*s,10),lit('#f4ecda'));pot.position.y=0.47*s;g.add(pot);
  box(g,1.3*s,0.1*s,1.3*s,GOLD(),0,0.97*s,0);
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.1*s,0.16*s,2.2*s,6),mat('#7a5a38'));tr.position.y=2.0*s;tr.rotation.z=0.05;g.add(tr);
  for(let i=0;i<8;i++)L.leaves.push({x,y:3.05*s,z,a:i*Math.PI/4+x,t:0.9+((i*5)%3)*0.18,s:s*(0.85+((i*7)%4)*0.1),c:i});
  W.addCircle(S,x,z,0.7*s);
}
function sofa(S,x,z,rot,w,col){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;S.g.add(g);
  const m=mat(col||'#efe3c8'),gd=GOLD();
  box(g,w,0.55,1.25,m,0,0.55,0);box(g,w,0.9,0.35,m,0,1.1,-0.5);box(g,0.35,0.85,1.25,m,-w/2+0.17,0.85,0);box(g,0.35,0.85,1.25,m,w/2-0.17,0.85,0);
  box(g,w-0.6,0.18,1.0,lit('#fbf6ec'),0,0.9,0.08);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(p=>box(g,0.1,0.28,0.1,gd,p[0]*(w/2-0.1),0.14,p[1]*0.5));
  const c=Math.abs(Math.cos(rot))>0.5;W.addOBB(S,x,z,c?w/2:0.7,c?0.7:w/2,0,true);
}
function pilaster(S,x,z,rot,h,col){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;S.g.add(g);
  const gd=GOLD();
  box(g,1.5,0.5,0.6,lit('#e9dcc2'),0,0.25,0);box(g,1.1,h-1.25,0.4,mat(col||HX.marble),0,(h-0.25)/2,-0.05);
  for(let i=-1;i<=1;i++)box(g,0.05,h-1.65,0.06,gd,i*0.3,(h-0.25)/2,0.18);
  box(g,1.5,0.5,0.6,gd,0,h-0.5,0);box(g,1.7,0.28,0.7,lit('#e9dcc2'),0,h-0.15,0);
}
function column(S,x,z,h){
  const g=new THREE.Group();g.position.set(x,0,z);S.g.add(g);const gd=GOLD();
  box(g,2.1,0.45,2.1,lit('#e5d8bd'),0,0.22,0);box(g,1.7,0.3,1.7,gd,0,0.6,0);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.72,0.8,h-1.77,14),lit(HX.marble));sh.position.y=(h-0.27)/2;g.add(sh);   /* batang: dari atas plinth (0,75) sampai bawah kepala kolom (h-1,02), tanpa celah */
  for(let i=0;i<8;i++){const a=i*Math.PI/4,fl=new THREE.Mesh(new THREE.BoxGeometry(0.06,h-2.3,0.08),gd);fl.position.set(Math.cos(a)*0.77,(h-0.27)/2,Math.sin(a)*0.77);fl.rotation.y=-a;g.add(fl);}
  box(g,1.8,0.34,1.8,gd,0,h-0.85,0);box(g,2.2,0.3,2.2,lit('#e5d8bd'),0,h-0.5,0);box(g,2.5,0.3,2.5,gd,0,h-0.2,0);
  W.addCircle(S,x,z,1.05);
}
function sconce(S,x,y,z,rot){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;S.g.add(g);
  box(g,0.2,0.7,0.1,GOLD(),0,0,0);box(g,0.08,0.08,0.4,GOLD(),0,0.3,0.2);
  const sh=new THREE.Mesh(new THREE.ConeGeometry(0.32,0.5,8,1,true),new THREE.MeshBasicMaterial({color:0xfff0c8,side:THREE.DoubleSide}));sh.position.set(0,0.35,0.42);g.add(sh);
  const wp=g.localToWorld(new THREE.Vector3(0,0.35,0.42));
  W.glow(S,wp.x,wp.y,wp.z,0xffd68a,2.6,{base:0.8,flick:7});
}
/* jendela lengkung dengan pemandangan kota + tirai + bingkai emas. side: -1 dinding kiri (menghadap +x), +1 dinding kanan */
function windowBay(S,side,z,y0,w,h,tex,th){
  const wx=side*31.88,rot=side<0?Math.PI/2:-Math.PI/2,inw=-side;
  const g=new THREE.Group();g.position.set(wx,0,z);g.rotation.y=rot;S.g.add(g);
  const win=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:0.5,fog:false}));win.position.set(0,y0+h/2,0.02);g.add(win);
  const gd=GOLD(),fr=0.28,top=y0+h-w/2;
  box(g,fr,h-w/2+0.1,0.3,gd,-w/2-fr/2,y0+(h-w/2)/2,0.12);box(g,fr,h-w/2+0.1,0.3,gd,w/2+fr/2,y0+(h-w/2)/2,0.12);box(g,w+fr*2,0.35,0.4,gd,0,y0-0.1,0.14);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(w/2+fr/2,fr/2,6,22,Math.PI),gd);arc.position.set(0,top,0.12);g.add(arc);
  box(g,w,0.12,0.14,gd,0,y0+h*0.45,0.1);box(g,0.12,h*0.55,0.14,gd,0,y0+h*0.45-h*0.275+0.06,0.1);
  /* tirai */
  const cm=new THREE.MeshBasicMaterial({map:pleatTex(th.c0,th.c1),side:THREE.DoubleSide});
  [-1,1].forEach(sg=>{const cw=1.3,c=new THREE.Mesh(new THREE.PlaneGeometry(cw,h+0.8),cm);c.position.set(sg*(w/2+cw/2-0.1),y0+(h+0.8)/2-0.1,0.25);g.add(c);
    const tb=new THREE.Mesh(new THREE.SphereGeometry(0.17,6,5),gd);tb.position.set(sg*(w/2-0.1),y0+h*0.34,0.36);g.add(tb);});
  /* kain penutup bagian atas (swag) */
  box(g,w+4.0,0.55,0.55,mat(th.c0),0,top+w/2+0.5,0.28);box(g,w+4.2,0.12,0.6,gd,0,top+w/2+0.82,0.3);
  const wxx=wx+inw*0.9;
  W.glow(S,wxx,y0+h*0.55,z,0xffd9a0,5.5,{base:0.35});
  return g;
}
/* sekat pemisah ruang pria/wanita: dasar marmer, pilar emas beralur, panel berlubang motif bintang, tutup berhias bunga. z0<z1. */
function partition(S,L,x,z0,z1,top,wain){
  const len=z1-z0,n=Math.max(2,Math.round(len/3.6)),bay=len/n,gd=GOLD();
  const lat=new THREE.MeshBasicMaterial({map:latticeTex(),alphaTest:0.5,side:THREE.DoubleSide});lat.map.wrapS=THREE.RepeatWrapping;
  wain=wain||0;
  for(let i=0;i<n;i++){
    const zc=z0+bay*(i+0.5);
    box(S.g,0.62,2.5,bay-0.3,lit('#efe5cf'),x,2.5/2+wain,zc);box(S.g,0.7,0.16,bay-0.3,gd,x,2.55+wain,zc);box(S.g,0.7,0.14,bay-0.3,gd,x,0.25+wain,zc);
    const pn=new THREE.Mesh(new THREE.PlaneGeometry(bay-0.3,top-3.0),lat);pn.rotation.y=Math.PI/2;pn.position.set(x,2.62+wain+(top-3.0)/2,zc);S.g.add(pn);
    box(S.g,0.5,0.4,bay-0.3,gd,x,top+wain-0.2,zc);box(S.g,0.62,0.18,bay-0.1,lit('#efe5cf'),x,top+wain+0.1,zc);
  }
  for(let i=0;i<=n;i++){
    const zc=z0+bay*i,g=new THREE.Group();g.position.set(x,wain,zc);S.g.add(g);
    const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.3,top-0.56,10),gd);sh.position.y=(top+0.44)/2;g.add(sh);
    box(g,0.78,0.5,0.78,lit('#e5d8bd'),0,0.25,0);box(g,0.7,0.22,0.7,gd,0,top+0.05,0);box(g,0.9,0.18,0.9,gd,0,top+0.25,0);
    const fb=new THREE.Mesh(new THREE.IcosahedronGeometry(0.34,0),mat(i%2?'#f7b8c9':'#9fc8a2'));fb.position.set(0,top+0.7,0);g.add(fb);
    [-1,1].forEach(sg=>sconce(S,x+sg*0.62,wain+4.6,zc,sg>0?Math.PI/2:-Math.PI/2));
  }
  /* karangan bunga di sepanjang puncak sekat */
  for(let i=0;i<Math.floor(len/0.7);i++){const zc=z0+0.4+i*0.7;L.flowers.push({x:x+((i*7)%5-2)*0.08,y:top+wain+0.45+((i*11)%4)*0.1,z:zc,c:i,s:0.8+((i*13)%5)*0.12});}
  W.addOBB(S,x,(z0+z1)/2,0.36,len/2+0.3,0,true);
}
/* speaker lantai (kotak PA): kabinet hitam berbingkai emas, dua woofer, tweeter, lampu indikator. Registrasi di S.speakers;
   js/speaker.js memutar audio bila admin mengunggahnya, woofer berdenyut mengikuti level suara. rot: arah hadap (0 = +z). */
function speakerBox(S,x,z,rot,sc){
  const y=S.H(x,z),g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;g.scale.setScalar(sc||1);g.userData.dyn=true;S.g.add(g);   /* dyn: tidak digabung, karena woofer dan lampunya bergerak */
  const blk=mat('#1d1924',{shininess:30,specular:0x222222}),gd=GOLD(),cone=mat('#3a3544'),dust=mat('#0e0c13');
  box(g,1.5,0.2,1.2,gd,0,0.1,0);box(g,1.4,3.2,1.05,blk,0,1.8,0);box(g,1.5,0.14,1.15,gd,0,3.45,0);box(g,1.5,0.1,1.15,gd,0,0.25,0);
  const fr=0.54,woofers=[];
  [[0.95,0.46],[2.15,0.46]].forEach(p=>{
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.46,0.05,6,18),gd);ring.position.set(0,p[0]+0.35,fr);g.add(ring);
    const wf=new THREE.Group();wf.position.set(0,p[0]+0.35,fr);g.add(wf);
    const c=new THREE.Mesh(new THREE.CylinderGeometry(0.44,0.2,0.2,16).rotateX(Math.PI/2),cone);c.position.z=0.0;wf.add(c);
    const dm=new THREE.Mesh(new THREE.SphereGeometry(0.14,8,6,0,6.2832,0,Math.PI/2).rotateX(Math.PI/2),dust);dm.position.z=0.1;wf.add(dm);
    woofers.push(wf);});
  const tw=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,0.08,12).rotateX(Math.PI/2),gd);tw.position.set(0,3.05,fr);g.add(tw);
  const led=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,5),new THREE.MeshBasicMaterial({color:0x7a1f1f}));led.position.set(0.5,0.6,fr);g.add(led);
  W.addCircle(S,x,z,0.95);   /* padat */
  const sp={x,z,y,woofers,led,g};(S.speakers||(S.speakers=[])).push(sp);
  return sp;
}
/* panggung tamu pria/wanita: sofa takhta berhias */
function throne(S,x,z,th){
  const y=S.H(x,z),g=new THREE.Group();g.position.set(x,y,z);S.g.add(g);
  const gd=GOLD(),vel=lit(th.main,{emissive:'#2a1a22'});
  box(g,5.8,0.5,2.1,lit('#efe5cf'),0,0.25,0);box(g,5.4,0.65,1.8,vel,0,0.8,0);box(g,5.6,0.12,1.95,gd,0,1.16,0);
  box(g,5.6,2.9,0.45,vel,0,2.0,-0.78);box(g,0.5,1.5,1.8,vel,-2.75,1.3,0);box(g,0.5,1.5,1.8,vel,2.75,1.3,0);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(g,0.14,0.14,0.08,gd,-2.0+i*1.0,1.5+j*0.8,-0.54);
  [-2.9,2.9].forEach(sx=>{const f=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.8,6),gd);f.position.set(sx,3.1,-0.78);g.add(f);});
  const crown=new THREE.Mesh(new THREE.TorusGeometry(2.0,0.14,6,18,Math.PI),gd);crown.position.set(0,3.4,-0.78);g.add(crown);
  const rf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.4,0),flo(th.flower[0]));rf.position.set(0,5.5,-0.78);g.add(rf);
  W.addOBB(S,x,z-0.1,3.05,1.3,0,true);   /* sofa takhta padat: tidak bisa ditembus atau dipijak */
}

/* ----------------------------------------------------------------- SCENE */
const TH_PRIA={main:HX.em,dark:'#1f5a4a',seat:'#fbf6ec',flower:['#ffffff','#f4f1e6','#9fc8a2','#e8cd82','#cfe3d3'],petal:['#ffffff','#f4f1e6','#cfe3d3','#fff2c4']};
const TH_WANITA={main:HX.rose,dark:'#a8486a',seat:'#fbf6ec',flower:['#f7b8c9','#fbf6ec','#f08aa6','#fff2c4','#e9a3b5'],petal:['#fbd5df','#ffffff','#f7b8c9','#fff2c4']};
/* SHS = permukaan tempat kaki berdiri. Alas, lapisan emas, karpet, dan karpet bundar semuanya dipasang DI BAWAH SHS (kaki tidak lagi tenggelam di karpet). Empat anak tangga rendah (0,16 tiap anak). */
const SHS=0.64;
const stageH=(x,z)=>{if(Math.abs(x)>27.2||z>-15.6)return 0;if(z>-16.4)return 0.16;if(z>-17.2)return 0.32;if(z>-18.0)return 0.48;return SHS;};

W.scenes.ballroom={
  chapterTitle:'Grand Ballroom',card:['','Grand Ballroom',"Walimatul 'Urs {pria} & {wanita}"],hourBefore:0,
  spawn:{x:0,z:40.6,yaw:0},camDist:11,camPitch:0.42,menuOrbit:16,menuHeight:8.5,menuCenter:{x:0,z:-8},
  build(S){
    const rng=mulberry32(88);
    S.H=stageH;
    S.bounds={x0:-31.2,x1:31.2,z0:-31.2,z1:43.3};S.fog={near:120,far:420};
    S.camClamp={x0:-31.4,x1:31.4,z0:-31.4,z1:43.5,ymax:11.6};S.lightMul=1;
    S.light={hc:'#fff0d6',hg:'#bfa77c',hi:0.62,sc:'#ffe2b0',si:0.3,nf:1,fog:'#2a2030'};
    S.floorKind=(x,z)=>z>14?'stone':(Math.abs(Math.abs(x)-14)<1.7&&z<14.5&&z>-16?'carpet':(z<-17?'carpet':'stone'));
    S.petals=null;
    const L={plates:[],flames:[],leaves:[],flowers:[],cry:[]};
    const gd=GOLD(),ivory=lit(HX.ivory);
    const LH=13,BH=18;     /* tinggi plafon lobi dan ballroom */

    /* ---------- lantai ---------- */
    {const mt=marbleTex();mt.repeat.set(64/8,76/8);
      const fl=new THREE.Mesh(new THREE.PlaneGeometry(64,76).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:mt,color:0xe9e4d6}));fl.position.set(0,0,6);S.g.add(fl);
      const md=new THREE.Mesh(new THREE.PlaneGeometry(22,22).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:medallionTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));md.position.set(0,0.03,26);S.g.add(md);
      /* karpet jalan di lobi sampai pintu, dan lorong di tiap ruang */
      strip(S,0,3.2,43,31,0.05,0x6e1f33,1);[-1.4,1.4].forEach(x=>strip(S,x,0.2,43,31,0.07,0xe8cd82,2));
      strip(S,0,3.2,21.5,18.8,0.05,0x6e1f33,1);[-1.4,1.4].forEach(x=>strip(S,x,0.2,21.5,18.8,0.07,0xe8cd82,2));
      [[-14,0x1f5a4a],[14,0xa8486a]].forEach(p=>{strip(S,p[0],3.6,19,-15.8,0.05,p[1],1);[-1.6,1.6].forEach(o=>strip(S,p[0]+o,0.24,19,-15.8,0.07,0xe8cd82,2));});
      /* kolam cahaya di bawah tiap kandelir */
      const pool=new THREE.MeshBasicMaterial({map:W.tex.dot,color:0xffe2a0,transparent:true,opacity:0.34,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8});
      [[-14,-22],[14,-22],[-14,-9],[14,-9],[-14,2],[14,2]].forEach(p=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2),pool);m.position.set(p[0],0.09,p[1]);S.g.add(m);});
      [[0,26,20],[-14,29,12],[14,29,12]].forEach(p=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(p[2],p[2]).rotateX(-Math.PI/2),pool);m.position.set(p[0],0.09,p[1]);S.g.add(m);});
    }
    /* ---------- dinding, plafon, lis ---------- */
    {const dm=damaskTex('#efe3cb','rgba(201,162,75,.55)');dm.repeat.set(76/5,18/5);
      const wallM=new THREE.MeshBasicMaterial({map:dm,side:THREE.DoubleSide});
      [[-32,Math.PI/2],[32,-Math.PI/2]].forEach(w=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(76,BH),wallM);m.rotation.y=w[1];m.position.set(w[0],BH/2,6);S.g.add(m);});
      const dm2=damaskTex('#efe3cb','rgba(201,162,75,.55)');dm2.repeat.set(64/5,18/5);
      const wm2=new THREE.MeshBasicMaterial({map:dm2,side:THREE.DoubleSide});
      const back=new THREE.Mesh(new THREE.PlaneGeometry(64,BH),wm2);back.position.set(0,BH/2,-32);S.g.add(back);
      /* plafon */
      const ct=ceilingTex();ct.repeat.set(64/8,46/8);const cmat=new THREE.MeshBasicMaterial({map:ct,side:THREE.DoubleSide});
      const c1=new THREE.Mesh(new THREE.PlaneGeometry(64,46).rotateX(Math.PI/2),cmat);c1.position.set(0,BH,-9);S.g.add(c1);
      const ct2=ceilingTex();ct2.repeat.set(64/8,30/8);
      const c2=new THREE.Mesh(new THREE.PlaneGeometry(64,30).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({map:ct2,side:THREE.DoubleSide}));c2.position.set(0,LH,29);S.g.add(c2);
      /* wainscot marmer + lis emas */
      [-31.7,31.7].forEach(x=>{box(S.g,0.5,2.7,76,lit('#efe5cf'),x,1.35,6);box(S.g,0.62,0.2,76,gd,x,2.75,6);box(S.g,0.62,0.22,76,gd,x,0.11,6);});
      box(S.g,64,2.7,0.5,lit('#efe5cf'),0,1.35,-31.7);box(S.g,64,0.2,0.62,gd,0,2.75,-31.7);
      /* balok plafon emas & lis keliling (cove light) */
      [-20,-8,4].forEach(z=>{box(S.g,64,0.5,0.9,gd,0,BH-0.25,z);box(S.g,64,0.14,0.5,mat('#fff0c4'),0,BH-0.58,z);});
      [-31.4,31.4].forEach(x=>{box(S.g,0.9,0.6,76,gd,x,BH-0.3,6);box(S.g,0.5,0.14,76,mat('#fff0c4'),x,BH-0.66,6);box(S.g,0.9,0.5,76,gd,x,LH-0.25,29);});
      box(S.g,64,0.6,0.9,gd,0,BH-0.3,-31.4);box(S.g,64,0.14,0.5,mat('#fff0c4'),0,BH-0.66,-31.4);
      box(S.g,64,0.5,0.9,gd,0,LH-0.25,43.4);box(S.g,64,0.14,0.5,mat('#fff0c4'),0,LH-0.58,43.4);
      for(let i=0;i<14;i++){const z=-28+i*3.4;[-30.5,30.5].forEach(x=>W.glow(S,x,BH-0.9,z,0xffe2a0,3.6,{base:0.55}));}
      for(let i=0;i<8;i++)[-30.5,30.5].forEach(x=>W.glow(S,x,LH-0.9,16+i*3.6,0xffe2a0,3.4,{base:0.55}));
    }
    /* ---------- dinding pemisah lobi / ballroom (z=14) ---------- */
    {const DZ=14;
      [[-24.6,14.8],[0,21.6],[24.6,14.8]].forEach(s=>{box(S.g,s[1],BH,0.8,lit('#f0e6cf'),s[0],BH/2,DZ);});
      W.addOBB(S,-24.6,DZ,7.4,0.5,0,true);W.addOBB(S,24.6,DZ,7.4,0.5,0,true);W.addOBB(S,0,DZ,10.8,0.5,0,true);
      /* lintel di atas pintu */
      [-14,14].forEach(x=>{box(S.g,6.4,BH-8.4,0.8,lit('#f0e6cf'),x,8.4+(BH-8.4)/2,DZ);box(S.g,7.2,0.5,1.1,gd,x,8.55,DZ);box(S.g,6.6,0.22,1.2,gd,x,9.0,DZ);});
      [-14,14].forEach(cx=>[-1,1].forEach(sg=>{const x=cx+sg*3.4,g=new THREE.Group();g.position.set(x,0,DZ);S.g.add(g);
        const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.38,0.44,7.4,10),gd);sh.position.y=4.2;g.add(sh);box(g,1.2,0.5,1.2,lit('#e5d8bd'),0,0.25,0);box(g,1.1,0.4,1.1,gd,0,8.1,0);}));
      /* papan nama di atas pintu (sisi lobi) */
      [[-14,'RUANG TAMU PRIA','Pintu masuk tamu pria',['#1f5a4a','#123a2f']],[14,'RUANG TAMU WANITA','Pintu masuk tamu wanita',['#a8486a','#702e46']]].forEach(d=>{
        const m=new THREE.Mesh(new THREE.PlaneGeometry(6.6,1.7),new THREE.MeshBasicMaterial({map:nameTex(660,170,d[1],d[2],{c1:d[3][0],c2:d[3][1]})}));m.position.set(d[0],10.6,DZ+0.62);S.g.add(m);
        W.glow(S,d[0],10.6,DZ+1.4,0xffe2a0,6,{base:0.4});});
      /* cahaya hangat dari pintu */
      [-14,14].forEach(x=>{W.glow(S,x,4.5,DZ+1.2,0xffd9a0,9,{base:0.45});W.glow(S,x,6.5,DZ-1.2,0xffe6b0,8,{base:0.5});});
      /* logo hotel di belakang meja penerima tamu */
      {const lg=new THREE.Mesh(new THREE.PlaneGeometry(9,2.8),new THREE.MeshBasicMaterial({map:canvasTex(900,280,(x,w,h)=>{
          const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2b2236');g.addColorStop(1,'#15101d');x.fillStyle=g;x.fillRect(0,0,w,h);
          x.strokeStyle='#d9b95a';x.lineWidth=7;x.strokeRect(10,10,w-20,h-20);x.lineWidth=2;x.strokeRect(24,24,w-48,h-48);
          x.textAlign='center';x.textBaseline='middle';x.fillStyle='#f4e3b0';textFit(x,hotelName().toUpperCase(),w/2,h*0.46,w*0.82,'700 {s}px "Playfair Display",Georgia,serif',h*0.3);
          x.fillStyle='#d9b95a';x.font='600 '+(h*0.15)+'px Poppins,sans-serif';x.fillText('\u2605 \u2605 \u2605 \u2605 \u2605',w/2,h*0.8);})}));lg.position.set(0,6.4,DZ+0.46);S.g.add(lg);W.glow(S,0,6.4,DZ+1.6,0xffe2a0,8,{base:0.45});}
      /* cermin berbingkai emas di dinding lobi */
      const mir=new THREE.MeshBasicMaterial({map:mirrorTex()});
      [-26.5,-22,-7,7,22,26.5].forEach(x=>{const mx=x;box(S.g,3.1,5.2,0.12,gd,mx,5.6,DZ+0.5);const m=new THREE.Mesh(new THREE.PlaneGeometry(2.7,4.8),mir);m.position.set(mx,5.6,DZ+0.58);S.g.add(m);});
      [-18,-10.2,10.2,18].forEach(x=>{if(Math.abs(x)>9)pilaster(S,x+(x<0?-0.0:0.0),DZ+0.6,0,12,HX.marble);});
      /* sisi ballroom: wallpaper damask, lis emas, cermin, dan lampu dinding */
      {const dt=damaskTex('#efe3cb','rgba(201,162,75,.55)');
       [[-24.6,14.8],[0,21.6],[24.6,14.8]].forEach(sg=>{dt.repeat.set(sg[1]/5,BH/5);
         const pl=new THREE.Mesh(new THREE.PlaneGeometry(sg[1],BH),new THREE.MeshBasicMaterial({map:dt.clone(),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
         pl.material.map.repeat.set(sg[1]/5,BH/5);pl.material.map.needsUpdate=true;pl.rotation.y=Math.PI;pl.position.set(sg[0],BH/2,DZ-0.42);S.g.add(pl);
         box(S.g,sg[1],2.7,0.2,lit('#efe5cf'),sg[0],1.35,DZ-0.5);box(S.g,sg[1],0.2,0.3,GOLD(),sg[0],2.75,DZ-0.5);box(S.g,sg[1],0.3,0.3,GOLD(),sg[0],BH-0.3,DZ-0.5);});
       [-26.5,-22,-7,7,22,26.5].forEach(x=>{box(S.g,3.1,5.2,0.12,GOLD(),x,6.4,DZ-0.5);const m=new THREE.Mesh(new THREE.PlaneGeometry(2.7,4.8),mir);m.rotation.y=Math.PI;m.position.set(x,6.4,DZ-0.58);S.g.add(m);});
       [-14,14].forEach(x=>{const lm=new THREE.Mesh(new THREE.PlaneGeometry(6.4,BH-8.4),new THREE.MeshBasicMaterial({map:dt.clone(),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));lm.material.map.repeat.set(6.4/5,(BH-8.4)/5);lm.material.map.needsUpdate=true;lm.rotation.y=Math.PI;lm.position.set(x,8.4+(BH-8.4)/2,DZ-0.42);S.g.add(lm);});
       [-24.25,-4.9,4.9,24.25].forEach(x=>sconce(S,x,7.0,DZ-0.5,Math.PI));}
    }
    /* ---------- jendela kota, pilaster, sconce di dinding samping ---------- */
    {const cT=[cityTex(3,false),cityTex(9,true),cityTex(14,false)];
      const thM={c0:'#1f5a4a',c1:'#2f7a64'},thW={c0:'#a8486a',c1:'#c9688a'},thL={c0:'#c9b27a',c1:'#efe0b4'};
      [-24,-16,-8,0,8].forEach((z,i)=>{windowBay(S,-1,z,2.8,5.2,11,cT[i%3],thM);windowBay(S,1,z,2.8,5.2,11,cT[(i+1)%3],thW);});
      [22,30,38].forEach((z,i)=>{windowBay(S,-1,z,2.4,5.2,8.8,cT[i%3],thL);windowBay(S,1,z,2.4,5.2,8.8,cT[(i+2)%3],thL);});
      [-28,-20,-12,-4,4,12].forEach(z=>[-1,1].forEach(sg=>pilaster(S,sg*31.45,z,sg<0?Math.PI/2:-Math.PI/2,BH,HX.marble)));
      [18,26,34,42].forEach(z=>[-1,1].forEach(sg=>pilaster(S,sg*31.45,z,sg<0?Math.PI/2:-Math.PI/2,LH,HX.marble)));
    }
    /* ---------- kaca depan hotel (lobi) ---------- */
    {const fa=new THREE.Mesh(new THREE.PlaneGeometry(63,LH-2.8),new THREE.MeshBasicMaterial({map:facadeTex(),fog:false}));fa.rotation.y=Math.PI;fa.position.set(0,2.8+(LH-2.8)/2,43.85);S.g.add(fa);
      for(let i=-6;i<=6;i++){box(S.g,0.34,LH-2.4,0.4,gd,i*5,2.8+(LH-2.8)/2,43.5);}
      box(S.g,64,0.5,0.7,gd,0,LH-1.1,43.5);box(S.g,64,0.4,0.7,gd,0,3.1,43.5);box(S.g,64,2.9,0.5,lit('#efe5cf'),0,1.45,43.6);
      /* pintu kaca besar di tengah */
      [-1,1].forEach(sg=>{box(S.g,0.2,7.2,0.3,gd,sg*3.0,3.6+0.3,43.4);});box(S.g,6.4,0.3,0.4,gd,0,7.9,43.4);
      const sg=new THREE.Mesh(new THREE.PlaneGeometry(7.4,1.4),new THREE.MeshBasicMaterial({map:nameTex(740,140,'SELAMAT DATANG',hotelName(),{c1:'#2b2236',c2:'#15101d'})}));sg.rotation.y=Math.PI;sg.position.set(0,9.4,43.45);S.g.add(sg);
      for(let i=0;i<7;i++)W.glow(S,-18+i*6,LH-1.6,42.4,0xffe2a0,3.4,{base:0.5});
    }
    /* ---------- kolom lobi, air mancur, lorong ---------- */
    [[-11,33],[11,33],[-11,21],[11,21]].forEach(p=>column(S,p[0],p[1],LH));
    /* ---------- air mancur: air beriak, mangkuk bertingkat dengan tirai air jatuh, pancuran lengkung dari tepi kolam ---------- */
    {const cx=0,cz=26,g=new THREE.Group();g.position.set(cx,0,cz);S.g.add(g);
      const stone=lit('#f1e9d8'),WY=0.74;   /* WY = tinggi permukaan air kolam */
      /* tekstur air: riak terang di atas biru, dan guratan vertikal untuk air yang jatuh */
      const rippleT=canvasTex(256,256,(x,w,h)=>{
        const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#1d86c6');gr.addColorStop(0.5,'#2f9fdc');gr.addColorStop(1,'#1a7ebc');x.fillStyle=gr;x.fillRect(0,0,w,h);
        const r=mulberry32(3);x.lineCap='round';
        for(let i=0;i<46;i++){const y0=r()*h,x0=r()*w,len=30+r()*60;x.strokeStyle='rgba(255,255,255,'+(0.10+r()*0.22)+')';x.lineWidth=1+r()*2.2;
          for(const ox of [-w,0,w]){x.beginPath();x.moveTo(x0+ox,y0);x.bezierCurveTo(x0+ox+len*0.3,y0-6-r()*5,x0+ox+len*0.7,y0+6+r()*5,x0+ox+len,y0);x.stroke();}}
        for(let i=0;i<30;i++){x.fillStyle='rgba(255,255,255,'+(0.06+r()*0.14)+')';x.beginPath();x.ellipse(r()*w,r()*h,6+r()*14,2+r()*4,0,0,6.2832);x.fill();}
      });rippleT.wrapS=rippleT.wrapT=THREE.RepeatWrapping;rippleT.repeat.set(3,3);
      const fallT=canvasTex(128,256,(x,w,h)=>{x.clearRect(0,0,w,h);const r=mulberry32(9);
        for(let i=0;i<34;i++){const px=r()*w,len=60+r()*150,y0=r()*h,wd=1.5+r()*3.5,a=0.35+r()*0.5;
          for(const oy of [-h,0,h]){const gr=x.createLinearGradient(0,y0+oy,0,y0+oy+len);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.2,'rgba(235,248,255,'+a+')');gr.addColorStop(0.8,'rgba(235,248,255,'+a+')');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(px,y0+oy,wd,len);}}
      });fallT.wrapS=fallT.wrapT=THREE.RepeatWrapping;
      const streak=(rx,ry)=>{const t=fallT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;};
      const sheetM=(rep)=>new THREE.MeshBasicMaterial({map:streak(rep,1),color:0xd8f1ff,transparent:true,opacity:0.8,side:THREE.DoubleSide,depthWrite:false,fog:false});
      const sheets=[];
      /* kolam: dinding marmer, dasar gelap kehijauan, permukaan air beriak */
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(4.3,4.5,0.9,28,1,true),(()=>{const m=stone.clone();m.side=THREE.DoubleSide;return m;})());rim.position.y=0.45;g.add(rim);
      const rg=new THREE.Mesh(new THREE.TorusGeometry(4.34,0.15,6,32).rotateX(Math.PI/2),GOLD());rg.position.y=0.92;g.add(rg);
      const bed=new THREE.Mesh(new THREE.CircleGeometry(4.15,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x0e5a8a}));bed.position.y=0.5;g.add(bed);
      const lining=new THREE.Mesh(new THREE.CylinderGeometry(4.26,4.26,0.42,28,1,true),new THREE.MeshBasicMaterial({color:0x1a78b4,side:THREE.DoubleSide}));lining.position.y=0.71;g.add(lining);   /* dinding dalam kolam berubin biru */
      const wg=new THREE.RingGeometry(0.01,4.18,40,12).rotateX(-Math.PI/2);
      const wm=new THREE.MeshPhongMaterial({color:0x1f8fd0,map:rippleT,emissive:0x0a5aa0,emissiveIntensity:0.6,specular:0x9fd0ee,shininess:80,transparent:true,opacity:0.94,depthWrite:false});
      const wt=new THREE.Mesh(wg,wm);wt.position.y=WY;wt.renderOrder=3;g.add(wt);
      const wp=wg.attributes.position,wbase=Float32Array.from(wp.array);
      const foam=new THREE.Mesh(new THREE.RingGeometry(3.7,4.2,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xcfeeff,transparent:true,opacity:0.14,depthWrite:false,fog:false}));foam.position.y=WY+0.01;foam.renderOrder=4;g.add(foam);
      /* mangkuk bertingkat */
      const lathe=(pts,col)=>new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),26),col);
      const bowl=(r,y,col)=>{const b=lathe([[0.01,0],[r*0.4,0.04],[r*0.85,0.28],[r,0.5],[r*0.95,0.54],[r*0.8,0.32],[r*0.38,0.12],[0.01,0.1]],col);b.position.y=y;b.material.side=THREE.DoubleSide;g.add(b);
        const wr=new THREE.Mesh(new THREE.CircleGeometry(r*0.9,26).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0x1f8fd0,map:rippleT,emissive:0x0a5aa0,emissiveIntensity:0.6,shininess:80,specular:0x9fd0ee,transparent:true,opacity:0.95,depthWrite:false}));wr.position.y=y+0.4;wr.renderOrder=3;g.add(wr);return wr;};
      const stem=(r0,r1,y0,y1)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,y1-y0,12),GOLD());m.position.y=(y0+y1)/2;g.add(m);};
      stem(0.8,0.5,0.7,2.6);box(g,2.2,0.18,2.2,GOLD(),0,0.8,0);
      bowl(2.2,2.6,stone);stem(0.5,0.3,3.05,4.0);bowl(1.35,4.0,lit('#f6efdf'));stem(0.3,0.2,4.45,4.9);bowl(0.75,4.9,GOLD());
      const fin=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,6),GOLD());fin.position.y=5.2;g.add(fin);
      /* tirai air yang jatuh dari tepi tiap mangkuk */
      const sheet=(rTop,rBot,y0,y1,rep)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBot,y0-y1,36,1,true),sheetM(rep));m.position.y=(y0+y1)/2;m.renderOrder=5;g.add(m);sheets.push(m);};
      sheet(2.2,2.34,3.1,WY+0.02,16);sheet(1.35,1.46,4.5,3.0,10);sheet(0.75,0.84,5.4,4.4,6);
      /* pancuran tengah dan pancuran lengkung dari tepi kolam */
      const jetM=new THREE.MeshBasicMaterial({map:streak(1,2),color:0xe6f6ff,transparent:true,opacity:0.85,depthWrite:false,fog:false});
      const jet=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.17,1.1,10,1,true),jetM);jet.position.y=5.8;jet.renderOrder=5;g.add(jet);
      const arcM=new THREE.MeshBasicMaterial({map:streak(6,1),color:0xe0f3ff,transparent:true,opacity:0.78,depthWrite:false,fog:false});
      const NZ=14,landing=[];
      for(let i=0;i<NZ;i++){const a=i*Math.PI*2/NZ+0.12,pts=[];
        for(let k=0;k<=14;k++){const t=k/14,r=3.95-t*2.35,y=1.05+4*1.15*t*(1-t)-0.3*t*t;pts.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));}
        const tb=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.055,5,false),arcM);tb.renderOrder=5;g.add(tb);
        landing.push({x:cx+Math.cos(a)*1.65,z:cz+Math.sin(a)*1.65});
        const nz=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.13,0.18,6),GOLD());nz.position.set(Math.cos(a)*4.0,0.98,Math.sin(a)*4.0);g.add(nz);}
      /* bunga teratai mengapung */
      const lil=[];for(let i=0;i<13;i++){const a=i*2.4,r=1.9+((i*37)%17)/17*1.8;lil.push({x:Math.cos(a)*r,z:Math.sin(a)*r,c:i,ry:i});}
      W.inst({g},new THREE.ConeGeometry(0.3,0.16,7).translate(0,0.08,0),mat(0xffffff,{emissive:'#554a4a'}),lil,(q,d,im,i,c)=>{d.position.set(q.x,WY+0.03,q.z);d.rotation.y=q.ry;im.setColorAt(i,c.set(['#f7b8c9','#fbf6ec','#f08aa6','#fff2c4'][q.c%4]));});
      W.glow(S,cx,5.3,cz,0xcfeeff,5,{base:0.4,flick:3});W.glow(S,cx,1.2,cz,0x7fd0ff,4.5,{base:0.3});
      for(let i=0;i<8;i++){const a=i*Math.PI/4;W.glow(S,cx+Math.cos(a)*4.3,1.1,cz+Math.sin(a)*4.3,0xbfeaff,1.6,{base:0.5});}
      W.addCircle(S,cx,cz,4.6);   /* kolam padat: tidak bisa dimasuki atau dipijak */
      /* animasi: riak permukaan, air mengalir turun, percikan */
      let spl=0;
      S.ups.push((dt,S0)=>{const t=S0.t;
        for(let i=0;i<wp.count;i++){const x=wbase[i*3],z=wbase[i*3+2],r=Math.hypot(x,z);
          wp.setY(i,Math.sin(r*3.1-t*2.6)*0.022*(0.4+r/4.2)+Math.sin(x*1.7+t*1.3)*0.012+Math.cos(z*2.1-t*1.7)*0.012);}
        wp.needsUpdate=true;wg.computeVertexNormals();
        rippleT.offset.x=t*0.018;rippleT.offset.y=-t*0.026;
        sheets.forEach((m,i)=>{m.material.map.offset.y=(t*(1.0+i*0.15))%1;m.material.map.offset.x=i*0.37;});
        jetM.map.offset.y=-(t*1.7)%1;arcM.map.offset.x=-(t*0.9)%1;
        wm.emissiveIntensity=0.5+0.12*Math.sin(t*2.2);
        jet.scale.y=1+0.18*Math.sin(t*5);
        spl+=dt;if(spl>0.07){spl=0;const L0=landing[(Math.random()*landing.length)|0];
          W.emit(0,L0.x+rnd(-.12,.12),WY+0.1,L0.z+rnd(-.12,.12),rnd(-.4,.4),rnd(1.1,2.2),rnd(-.4,.4),rnd(0.5,0.9),rnd(0.16,0.26),'#e3f6ff',{g:6,a:0.75});
          const a=rnd(0,6.283),s=rnd(0.4,1.2);W.emit(0,cx,5.9,cz,Math.cos(a)*s,rnd(0.2,1.6),Math.sin(a)*s,rnd(0.9,1.3),rnd(0.14,0.24),'#e3f6ff',{g:8,a:0.8});}
        if(Math.random()<dt*2.5)W.emit(3,cx+rnd(-1.8,1.8),rnd(3.5,6),cz+rnd(-1.8,1.8),rnd(-.2,.2),rnd(.1,.5),rnd(-.2,.2),rnd(.9,1.5),rnd(.28,.45),'#ffffff',{g:0.3,a:0.8});
      });
    }
    /* gapura bunga penyambut */
    flowerArch(S,0,36,0,9.2,6.4,{pal:['#f7b8c9','#fbf6ec','#f08aa6','#fff2c4','#9fc8a2']});
    {const sn=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.0),new THREE.MeshBasicMaterial({map:nameTex(520,100,'Selamat Datang',null,{c1:'#fbf6ec',c2:'#efe2c6',fg:'#3b2c48'}),side:THREE.DoubleSide}));sn.position.set(0,S.H(0,36)+7.9,36);S.g.add(sn);}
    /* ---------- meja penerima tamu ---------- */
    {const g=new THREE.Group();g.position.set(0,0,17.9);S.g.add(g);
      box(g,10.5,0.8,1.0,lit('#f0e6cf'),0,0.4,0);box(g,10.9,0.14,1.3,lit('#fffaf0'),0,0.87,0);box(g,10.6,0.3,1.02,gd,0,0.2,0);
      [-4.2,-1.4,1.4,4.2].forEach(x=>box(g,2.2,0.4,0.06,GOLD(),x,0.55,0.52));
      box(g,0.8,0.14,0.55,mat('#6a3d52'),-3.2,1.02,0.05);box(g,0.7,0.06,0.45,ivory,-3.2,1.1,0.05);box(g,0.06,0.5,0.06,gd,-2.6,1.2,0.05);
      box(g,0.9,0.5,0.06,mat('#2b2236'),2.8,1.3,0.1);const bell=new THREE.Mesh(new THREE.SphereGeometry(0.18,8,5,0,6.2832,0,Math.PI/2),gd);bell.position.set(1.0,0.97,0.1);g.add(bell);
      for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.24,0),flo(['#f7b8c9','#fbf6ec','#f08aa6','#fff2c4'][i]));f.position.set(4.6,1.1+(i%2)*0.1,-0.1+i*0.08);g.add(f);}
      W.addOBB(S,0,17.9,5.4,0.6,0,true);
      hangBoardFree(S,g,-3.2);}
    /* ---------- ruang duduk lobi ---------- */
    [[-1],[1]].forEach(o=>{const sg=o[0];
      sofa(S,sg*27.4,27,sg<0?Math.PI/2:-Math.PI/2,6,'#efe3cb');sofa(S,sg*19.2,27,sg<0?-Math.PI/2:Math.PI/2,6,'#efe3cb');
      sofa(S,sg*23.3,23,Math.PI,5,sg<0?'#d8c9a4':'#e9cdd6');
      const ct=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,0.1,14),lit('#f1e9d8'));ct.position.set(sg*23.3,0.9,27);S.g.add(ct);const cl=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.6,0.9,8),gd);cl.position.set(sg*23.3,0.45,27);S.g.add(cl);
      for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.2,0),flo(sg<0?['#ffffff','#9fc8a2','#e8cd82'][i%3]:['#f7b8c9','#fbf6ec','#f08aa6'][i%3]));f.position.set(sg*23.3+Math.cos(i*1.3)*0.25,1.15,27+Math.sin(i*1.3)*0.25);S.g.add(f);}
      W.addCircle(S,sg*23.3,27,1.35);
      palm(S,L,sg*29.6,21,1.2);palm(S,L,sg*29.6,35,1.2);palm(S,L,sg*16,40.4,1.1);
    });
    palm(S,L,-6.2,41,1.0);palm(S,L,6.2,41,1.0);
    /* troli bagasi bellboy */
    {const g=new THREE.Group();g.position.set(-10.8,0,39.4);g.rotation.y=0.35;S.g.add(g);
      box(g,2.0,0.1,1.2,gd,0,0.45,0);[-0.9,0.9].forEach(x=>[-0.5,0.5].forEach(z=>box(g,0.06,0.4,0.06,mat('#8a6a4a'),x,0.2,z)));
      box(g,0.06,2.0,0.06,gd,-0.95,1.4,0);box(g,0.06,2.0,0.06,gd,0.95,1.4,0);box(g,1.9,0.06,0.06,gd,0,2.4,0);
      box(g,1.1,0.7,0.8,mat('#8c3a52'),-0.3,0.85,0);box(g,0.8,0.55,0.7,mat('#2b2236'),0.45,0.78,0.05);box(g,0.7,0.4,0.6,mat('#c9a85a'),0.2,1.4,0);
      W.addOBB(S,-10.8,39.4,1.1,0.65,0.35,true);}
    /* vas bunga besar di dekat pintu */
    [[-9.4,16.8],[9.4,16.8],[-19.6,16.8],[19.6,16.8]].forEach(p=>{
      /* vas guci: badan berbentuk guci (lathe), cincin emas, dasar bundar; rangkaian bunga duduk di atas gundukan daun hijau dengan daun menjuntai, jadi tidak melayang */
      const vx=p[0],vz=p[1],vg=new THREE.Group();vg.position.set(vx,0,vz);S.g.add(vg);
      const urn=new THREE.Mesh(new THREE.LatheGeometry([[0.01,0],[0.34,0],[0.4,0.08],[0.52,0.5],[0.46,0.95],[0.3,1.28],[0.32,1.42],[0.44,1.56],[0.4,1.62],[0.26,1.52],[0.01,1.5]].map(q=>new THREE.Vector2(q[0],q[1])),14),(()=>{const m=lit('#f4ecda');m.side=THREE.DoubleSide;return m;})());vg.add(urn);
      const bandG=(y,r)=>{const b=new THREE.Mesh(new THREE.TorusGeometry(r,0.045,5,14).rotateX(Math.PI/2),gd);b.position.y=y;vg.add(b);};bandG(0.55,0.53);bandG(1.34,0.3);bandG(1.6,0.42);
      const plinth=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.58,0.1,14),gd);plinth.position.y=0.05;vg.add(plinth);
      const leafM=mat('#4f8a56',{emissive:'#1f3a24'}),mound=new THREE.Mesh(new THREE.IcosahedronGeometry(0.7,1),leafM);mound.scale.set(1,0.62,1);mound.position.y=1.74;vg.add(mound);
      for(let i=0;i<9;i++){const a=i*Math.PI*2/9+0.3,lf=new THREE.Mesh(new THREE.ConeGeometry(0.16,1.15,4),leafM);lf.position.set(Math.cos(a)*0.5,1.78,Math.sin(a)*0.5);lf.rotation.set(Math.sin(a)*1.15,0,-Math.cos(a)*1.15);vg.add(lf);}
      for(let i=0;i<44;i++){const a=i*2.4,rr=Math.sqrt(i/44)*0.95,yy=1.85+Math.max(0,1-(rr/1.05)*(rr/1.05))*0.6;L.flowers.push({x:vx+Math.cos(a)*rr,y:yy,z:vz+Math.sin(a)*rr,c:i,s:1.1});}
      W.addCircle(S,vx,vz,0.7);W.glow(S,vx,3.0,vz,0xffe2c0,2.6,{base:0.4});});

    /* ---------- sekat pria / wanita ---------- */
    partition(S,L,0,-18.0,13.8,7.4,0);
    /* lanjutan sekat di atas panggung sampai backdrop */
    partition(S,L,0,-31.2,-18.0,9.2,SHS);

    /* ---------- panggung pelaminan ---------- */
    {const g=new THREE.Group();S.g.add(g);
      box(g,54.4,SHS-0.14,13.7,lit('#f1e9d8'),0,(SHS-0.14)/2,-24.85);box(g,54.4,0.48,0.8,lit('#e9dcc2'),0,0.24,-17.6);box(g,54.4,0.32,0.8,lit('#e9dcc2'),0,0.16,-16.8);box(g,54.4,0.16,0.8,lit('#e9dcc2'),0,0.08,-16.0);
      box(g,54.9,0.08,13.9,gd,0,SHS-0.12,-24.85);box(g,54.4,0.12,0.12,gd,0,SHS-0.1,-18.0);
      [-1,1].forEach(sg=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(26.4,13.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:sg<0?0x1f5a4a:0xa8486a,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));m.position.set(sg*13.6,SHS-0.08,-24.9);g.add(m);
        const e=new THREE.Mesh(new THREE.PlaneGeometry(26.4,0.24).rotateX(-Math.PI/2),decalMat(0xe8cd82,2));e.position.set(sg*13.6,SHS-0.06,-18.4);g.add(e);});
      /* backdrop */
      const bd=new THREE.Mesh(new THREE.PlaneGeometry(58,16.5),new THREE.MeshBasicMaterial({map:backdropTex()}));bd.position.set(0,SHS+8.2,-31.55);g.add(bd);
      box(g,58.4,0.5,0.4,gd,0,SHS+16.6,-31.5);box(g,0.5,16.8,0.4,gd,-29.1,SHS+8.3,-31.5);box(g,0.5,16.8,0.4,gd,29.1,SHS+8.3,-31.5);
      /* untaian lampu kelap-kelip di depan backdrop */
      const tw=[];for(let i=0;i<46;i+=(W.quality()==='lo'?2:1)){const x=-27.6+i*1.2;for(let j=0;j<12;j++)tw.push({x:x+((j*3)%3)*0.05,y:SHS+16-j*0.95-((i*7)%5)*0.1,z:-31.1+((j+i)%2)*0.06,c:(i+j)%4});}
      W.inst({g},new THREE.OctahedronGeometry(0.1,0),new THREE.MeshBasicMaterial({color:0xffffff}),tw,(q,d,im,i,c)=>{d.position.set(q.x,q.y,q.z);im.setColorAt(i,c.set(['#fff3c4','#ffe9a8','#ffffff','#ffd98a'][q.c]));});
      for(let i=0;i<10;i++)W.glow(S,-26+i*5.8,SHS+8.5+((i*7)%4),-30.6,0xffe2a0,4.6,{base:0.4,flick:4});
      /* lengkung bunga pelaminan */
      [-13.6,13.6].forEach(x=>{flowerArch(S,x,-29.4,0,13.2,8.6,{pal:x<0?TH_PRIA.flower:TH_WANITA.flower});throne(S,x,-27.3,x<0?TH_PRIA:TH_WANITA);
        /* karangan bunga di sisi sofa */
        for(let k=0;k<2;k++){const sx=x+(k?5.6:-5.6);
          for(let i=0;i<30;i++){const a=i*2.39,rr=Math.sqrt(i/30)*1.1;L.flowers.push({x:sx+Math.cos(a)*rr,y:SHS+1.4+Math.sqrt(Math.max(0,1-rr*rr/1.2))*1.2,z:-27.5+Math.sin(a)*rr,c:i+(x<0?0:2),s:1.2});}
          const vs=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.35,1.5,10),gd);vs.position.set(sx,SHS+0.75,-27.5);g.add(vs);W.addCircle(S,sx,-27.5,0.8);}
        /* karpet kecil di depan sofa */
        const rg=new THREE.Mesh(new THREE.CircleGeometry(3.6,24).rotateX(-Math.PI/2),decalMat(x<0?0x2f7a64:0xc9688a,3));rg.position.set(x,SHS-0.04,-23.6);g.add(rg);
        const rg2=new THREE.Mesh(new THREE.RingGeometry(3.4,3.6,32).rotateX(-Math.PI/2),decalMat(0xe8cd82,4));rg2.position.set(x,SHS-0.02,-23.6);g.add(rg2);
        W.glow(S,x,SHS+3.2,-25,0xffe2a0,7,{base:0.45});});
      /* deretan bunga di tepi panggung */
      for(let i=0;i<64;i++){const x=-26.6+i*0.84;if(Math.abs(x)<1.1)continue;L.flowers.push({x,y:SHS+0.42+((i*7)%4)*0.1,z:-18.4+((i*5)%3)*0.14,c:i+(x<0?0:3),s:1.0});}
      /* podium MC di tiap sisi */
      [[-24.6,-19.0,TH_PRIA],[24.6,-19.0,TH_WANITA]].forEach(p=>{const pg=new THREE.Group();pg.position.set(p[0],SHS,p[1]);g.add(pg);
        box(pg,1.3,1.5,0.9,mat(p[2].main),0,0.75,0);box(pg,1.5,0.12,1.1,gd,0,1.52,0);box(pg,0.06,0.5,0.06,gd,0,1.8,0.1);box(pg,0.24,0.14,0.14,mat('#2b2236'),0,2.1,0.12);
        W.addOBB(S,p[0],p[1],0.65,0.45,0,true);});
    }
    /* ---------- kandelir kristal ---------- */
    [[-14,-22],[14,-22],[-14,-9],[14,-9],[-14,2],[14,2]].forEach(p=>crystalChandelier(S,L.cry,p[0],12.6,p[1],1.5,BH));
    crystalChandelier(S,L.cry,0,9.9,26,2.0,LH);[[-14,29],[14,29]].forEach(p=>crystalChandelier(S,L.cry,p[0],9.2,p[1],1.2,LH));crystalChandelier(S,L.cry,0,9.4,38,1.1,LH);crystalChandelier(S,L.cry,0,9.4,18.5,0.9,LH);

    /* ---------- meja jamuan ---------- */
    let tn=0;
    [-1,1].forEach(sg=>{const th=sg<0?TH_PRIA:TH_WANITA,tag=sg<0?'M':'W';
      [6.2,21.8].forEach(ax=>[-12.5,-5.5,1.5,8.5].forEach(z=>banquetTable(S,L,sg*ax,z,th,tag+(tn++))));});
    /* prasmanan di dinding luar */
    buffet(S,L,-29.2,-2.5,18,Math.PI/2,TH_PRIA);buffet(S,L,29.2,-2.5,18,-Math.PI/2,TH_WANITA);
    /* sudut kopi (pria) dan sudut foto (wanita) */
    {const g=new THREE.Group();g.position.set(-29.4,0,-17.5);g.rotation.y=Math.PI/2;S.g.add(g);
      box(g,5,1.1,1.2,ivory,0,0.55,0);box(g,5.1,0.1,1.3,gd,0,1.15,0);
      for(let i=0;i<4;i++){const u=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.26,0.8,10),gd);u.position.set(-1.7+i*1.1,1.6,0);g.add(u);const lid=new THREE.Mesh(new THREE.SphereGeometry(0.28,8,5,0,6.2832,0,Math.PI/2),gd);lid.position.set(-1.7+i*1.1,2.0,0);g.add(lid);}
      W.addOBB(S,-29.4,-17.5,0.7,2.6,0,true);W.glow(S,-29.4,2.6,-17.5,0xffd9a0,3.4,{base:0.6,flick:5});
      hangBoardW(S,-30.4,-17.5,Math.PI/2,'Kopi & Teh','Sudut minuman');}
    {const x0=29.0,z0=-19.5,g=new THREE.Group();g.position.set(x0,0,z0);g.rotation.y=-Math.PI/2;S.g.add(g);
      const bd=new THREE.Mesh(new THREE.PlaneGeometry(6.4,5.2),new THREE.MeshBasicMaterial({map:canvasTex(640,520,(x,w,h)=>{
        const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#fbf1f0');gr.addColorStop(1,'#f1d6dc');x.fillStyle=gr;x.fillRect(0,0,w,h);const r=mulberry32(4);
        for(let i=0;i<420;i++){const px=r()*w,py=r()*h,s=8+r()*14;x.fillStyle=['#f7b8c9','#ffffff','#f08aa6','#fff2c4','#e9a3b5','#9fc8a2'][Math.floor(r()*6)];x.beginPath();x.arc(px,py,s,0,6.2832);x.fill();}
        x.fillStyle='rgba(255,255,255,.9)';x.fillRect(w*0.2,h*0.38,w*0.6,h*0.24);x.strokeStyle='#d9b95a';x.lineWidth=5;x.strokeRect(w*0.2,h*0.38,w*0.6,h*0.24);
        x.fillStyle='#3b2c48';x.textAlign='center';x.textBaseline='middle';textFit(x,CFG.pria.panggilan+' & '+CFG.wanita.panggilan,w/2,h*0.5,w*0.54,'italic 700 {s}px "Playfair Display",Georgia,serif',58);})}));bd.position.set(0,2.8,-0.05);g.add(bd);
      box(g,0.2,5.6,0.2,gd,-3.3,2.8,0);box(g,0.2,5.6,0.2,gd,3.3,2.8,0);box(g,6.8,0.2,0.2,gd,0,5.6,0);
      W.addOBB(S,x0,z0,0.4,3.3,0,true);W.glow(S,x0-1.5,3.4,z0,0xffe2c0,5,{base:0.5});}
    {const g=new THREE.Group();g.position.set(-29.0,0,-23.5);g.rotation.y=Math.PI/2;S.g.add(g);
      const bd=new THREE.Mesh(new THREE.PlaneGeometry(6.4,5.2),new THREE.MeshBasicMaterial({map:canvasTex(640,520,(x,w,h)=>{
        const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#f4f7f0');gr.addColorStop(1,'#dce8da');x.fillStyle=gr;x.fillRect(0,0,w,h);const r=mulberry32(6);
        for(let i=0;i<420;i++){const px=r()*w,py=r()*h,s=8+r()*14;x.fillStyle=['#ffffff','#cfe3d3','#8fc2a0','#e8cd82','#f4f1e6','#4f8a6a'][Math.floor(r()*6)];x.beginPath();x.arc(px,py,s,0,6.2832);x.fill();}
        x.fillStyle='rgba(255,255,255,.9)';x.fillRect(w*0.2,h*0.38,w*0.6,h*0.24);x.strokeStyle='#d9b95a';x.lineWidth=5;x.strokeRect(w*0.2,h*0.38,w*0.6,h*0.24);
        x.fillStyle='#3b2c48';x.textAlign='center';x.textBaseline='middle';textFit(x,CFG.pria.panggilan+' & '+CFG.wanita.panggilan,w/2,h*0.5,w*0.54,'italic 700 {s}px "Playfair Display",Georgia,serif',58);})}));bd.position.set(0,2.8,-0.05);g.add(bd);
      box(g,0.2,5.6,0.2,gd,-3.3,2.8,0);box(g,0.2,5.6,0.2,gd,3.3,2.8,0);box(g,6.8,0.2,0.2,gd,0,5.6,0);
      W.addOBB(S,-29.0,-23.5,0.4,3.3,0,true);W.glow(S,-27.5,3.4,-23.5,0xffe2c0,5,{base:0.5});}
    /* speaker: dua di panggung, dua di dinding ballroom (bawaan diam; lihat js/speaker.js dan config.js -> speaker) */
    speakerBox(S,-25.9,-26.2,0,1);speakerBox(S,25.9,-26.2,0,1);speakerBox(S,-30.2,11,Math.PI/2,1);speakerBox(S,30.2,11,-Math.PI/2,1);
    S.interacts.push(...S.speakers.map(sp=>({x:sp.x,z:sp.z,r:2.3,label:()=>W.speakerFx&&W.speakerFx.muted?'Nyalakan musik (speaker)':'Matikan musik (speaker)',enabled:()=>!!(W.speakerFx&&W.speakerFx.hasAudio),act:()=>W.speakerFx.toggle()})));
    S.ups.push(()=>{const fx=W.speakerFx,lv=fx?fx.level:0,on=fx&&fx.playing;S.speakers.forEach(sp=>{const k=1+lv*0.22*(on?1:0);sp.woofers.forEach((w,i)=>{w.scale.set(1,1,0.6+lv*(on?1:0)*(i?1:0.8));w.position.z=0.54+lv*0.05*(on?1:0);});sp.led.material.color.setHex(on?0x35e07a:(fx&&fx.hasAudio?0xd9a02a:0x7a1f1f));});});
    /* tanaman */
    [[-30,12],[30,12],[-30,-28],[30,-28],[-2.2,-30.4],[2.2,-30.4],[-30,-12.5],[30,-12.5]].forEach(p=>palm(S,L,p[0],p[1],1.15));
    /* lampu dinding tambahan di lobi */
    [-24.25,-4.9,4.9,24.25].forEach(x=>sconce(S,x,6.0,14.5,0));
    /* ---------- rangkaian bunga menggantung di atas lorong ---------- */
    [-1,1].forEach(sg=>{const th=sg<0?TH_PRIA:TH_WANITA,fi=th.flower;
      [-15.5,-3.5,8.5].forEach((z,zi)=>[-1.9,0,1.9].forEach((dx,k)=>{
        const cx=sg*14+dx,cy=9.2+(k===1?0.7:0),n=16;
        box(S.g,0.03,BH-cy,0.03,lit('#fbf6ec'),cx,(BH+cy)/2,z);
        for(let i=0;i<n;i++){const a=i*2.4+zi,rr=0.25+Math.sqrt(i/n)*0.75,yy=cy+Math.cos(a*0.7)*0.4;L.flowers.push({x:cx+Math.cos(a)*rr,y:yy,z:z+Math.sin(a)*rr,c:i+(sg<0?0:3)+zi,s:1.15});}
        L.flowers.push({x:cx,y:cy+0.55,z,c:1,s:1.5});}));});
    /* ---------- instansi kristal, piring, daun, bunga ---------- */
    W.inst(S,new THREE.OctahedronGeometry(0.1,0),new THREE.MeshBasicMaterial({color:0xffffff}),L.cry,(q,d,im,i,c)=>{d.position.set(q.x,q.y,q.z);d.scale.set(q.s*(q.big?1.5:1),q.s*(q.big?2.4:2.6),q.s*(q.big?1.5:1));d.rotation.y=i*0.7;im.setColorAt(i,c.set(['#eaf6ff','#fff6dc','#d6ecff'][q.c%3]));});
    W.inst(S,new THREE.CylinderGeometry(0.3,0.3,0.03,10),GOLD(),L.plates,(p,d)=>{d.position.set(p.x,p.y,p.z);});
    W.inst(S,new THREE.ConeGeometry(0.045,0.2,5),new THREE.MeshBasicMaterial({color:0xffd070}),L.flames,(p,d)=>{d.position.set(p.x,p.y,p.z);});
    {const lg=new THREE.ConeGeometry(0.26,2.7,4).translate(0,1.35,0);
     W.inst(S,lg,mat(0xffffff),L.leaves,(p,d,im,i,c)=>{d.rotation.order='YXZ';d.position.set(p.x,p.y,p.z);d.rotation.set(p.t,p.a,0);d.scale.set(p.s,p.s*0.9,p.s*0.4);im.setColorAt(i,c.setHSL(0.33+((p.c*3)%5)*0.012,0.45,0.26+((p.c*7)%4)*0.04));});}
    W.inst(S,new THREE.IcosahedronGeometry(0.3,0),mat(0xffffff,{emissive:'#6b5e5e'}),L.flowers,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);d.scale.setScalar(p.s||1);im.setColorAt(i,c.set(['#f7b8c9','#fbf6ec','#9fc8a2','#fff2c4','#f08aa6','#ffffff','#e8cd82','#cfe3d3'][p.c%8]));});

    /* ---------- kelopak & kilau jatuh dari plafon ---------- */
    S.ups.push((dt)=>{
      if(Math.random()<dt*3.2){const sg=Math.random()<0.5?-1:1,th=sg<0?TH_PRIA:TH_WANITA;W.emit(2,sg*rnd(2,28),16,rnd(-14,12),rnd(-.2,.2),-rnd(.5,.9),rnd(-.2,.2),rnd(9,13),0.3,pick(th.petal),{sw:0.8,a:0.9});}
      if(Math.random()<dt*2.4)W.emit(3,rnd(-28,28),rnd(8,15),rnd(-26,10),rnd(-.1,.1),-rnd(.1,.4),rnd(-.1,.1),rnd(2,4),rnd(.3,.55),'#ffe9a8',{a:0.8});
    });
    /* ---------- NPC ---------- */
    const N=(o)=>W.addNPC(S,o);
    S.sinta=N({id:1,key:'sinta',name:'Mbak Sinta',role:'Penerima Tamu',look:'sinta',x:0,z:16.6,fx:0,fz:1,still:true,wave:true,pitch:620,talk:n=>W.story.talk.sinta(n)});
    S.bram=N({id:2,key:'bram',name:'Pak Bram',role:'Penjaga Pintu Hotel',look:'doorman',x:4.6,z:41.6,fx:-0.4,fz:-0.9,still:true,pitch:380,talk:n=>W.story.talk.bram(n)});
    S.rudi=N({id:3,key:'rudi',name:'Mas Rudi',role:'Bellboy',look:'bellboy',x:-8.9,z:39.2,fx:0.3,fz:-0.9,still:true,pitch:520,talk:n=>W.story.talk.rudi(n)});
    S.umar=N({id:4,key:'umar',name:'Pak Haji Umar',role:'Tamu Kehormatan',look:'umar',x:-23.3,z:30.6,fx:0,fz:-1,still:true,pitch:350,talk:n=>W.story.talk.umar(n)});
    S.lia=N({id:5,key:'lia',name:'Bu Lia',role:'Tamu',look:'tamu3',x:23.3,z:30.6,fx:0,fz:-1,still:true,pitch:610,talk:n=>W.story.talk.lia(n)});
    S.hendra=N({id:6,key:'hendra',name:'Pak Hendra',role:'Penjaga Pintu · Ruang Pria',look:'ushP',x:-11.4,z:16.2,fx:0.3,fz:1,still:true,pitch:400,talk:n=>W.story.talk.usher(n,'pria')});
    S.nadia=N({id:7,key:'nadia',name:'Mbak Nadia',role:'Penjaga Pintu · Ruang Wanita',look:'ushW',x:11.4,z:16.2,fx:-0.3,fz:1,still:true,pitch:640,talk:n=>W.story.talk.usher(n,'wanita')});
    S.groom=N({id:8,key:'groom',name:CFG.pria.panggilan,role:'Mempelai Pria',look:'groom',x:-13.6,z:-23.4,fx:0.02,fz:1,still:true,pitch:400,talk:n=>W.story.talk.groom(n)});
    S.bapakP=N({id:9,key:'bapakP',name:W.parentLabel('pria','ayah'),role:'Ayah Mempelai Pria',look:'bapakP',x:-18.6,z:-23.6,fx:0.4,fz:1,still:true,pitch:360,talk:n=>W.story.talk.ortu(n,'pria','ayah')});
    S.bapakW=N({id:10,key:'bapakW',name:W.parentLabel('wanita','ayah'),role:'Ayah Mempelai Wanita',look:'bapakW',x:-8.6,z:-23.6,fx:-0.4,fz:1,still:true,pitch:370,talk:n=>W.story.talk.ortu(n,'wanita','ayah')});
    S.mcP=N({id:11,key:'mcP',name:'Pak Anton',role:'Pembawa Acara',look:'anton',x:-24.6,z:-20.2,fx:0.5,fz:0.8,still:true,pitch:420,talk:n=>W.story.talk.mc(n,'pria')});
    S.fotoP=N({id:12,key:'fotoP',name:'Mas Rama',role:'Fotografer',look:'foto',x:-9.8,z:-14.9,fx:-0.2,fz:-1,still:true,pitch:500,talk:n=>W.story.talk.foto(n)});
    S.dodi=N({id:13,key:'dodi',name:'Pak Dodi',role:'Tamu',look:'tamu1',x:-10.6,z:-8.8,fx:-0.2,fz:0.9,still:true,pitch:440,talk:n=>W.story.talk.dodi(n)});
    S.joko=N({id:14,key:'joko',name:'Pak Joko',role:'Seksi Konsumsi',look:'joko',x:-27.1,z:-5.6,fx:-1,fz:0,still:true,pitch:410,talk:n=>W.story.talk.joko(n)});
    S.fikri=N({id:15,key:'fikri',name:'Fikri',role:'Anak Tamu',look:'anak1',x:-10.5,z:4.5,fx:1,fz:0,wander:3,scale:0.8,pitch:740,talk:n=>W.story.talk.fikri(n)});
    S.bride=N({id:16,key:'bride',name:CFG.wanita.panggilan,role:'Mempelai Wanita',look:'bride',x:13.6,z:-23.4,fx:-0.02,fz:1,still:true,pitch:680,talk:n=>W.story.talk.bride(n)});
    S.ibuP=N({id:17,key:'ibuP',name:W.parentLabel('pria','ibu'),role:'Ibu Mempelai Pria',look:'ibuP',x:8.6,z:-23.6,fx:0.4,fz:1,still:true,pitch:600,talk:n=>W.story.talk.ortu(n,'pria','ibu')});
    S.ibuW=N({id:18,key:'ibuW',name:W.parentLabel('wanita','ibu'),role:'Ibu Mempelai Wanita',look:'ibuW',x:18.6,z:-23.6,fx:-0.4,fz:1,still:true,pitch:620,talk:n=>W.story.talk.ortu(n,'wanita','ibu')});
    S.mcW=N({id:19,key:'mcW',name:'Mbak Laila',role:'Pembawa Acara',look:'laila',x:24.6,z:-20.2,fx:-0.5,fz:0.8,still:true,pitch:650,talk:n=>W.story.talk.mc(n,'wanita')});
    S.fotoW=N({id:20,key:'fotoW',name:'Mbak Dian',role:'Fotografer',look:'dian',x:9.8,z:-14.9,fx:0.2,fz:-1,still:true,pitch:600,talk:n=>W.story.talk.foto(n)});
    S.wati=N({id:21,key:'wati',name:'Bu Wati',role:'Tamu',look:'tamu2',x:10.6,z:-8.8,fx:0.2,fz:0.9,still:true,pitch:600,talk:n=>W.story.talk.wati(n)});
    S.siti=N({id:22,key:'siti',name:'Bu Siti',role:'Seksi Konsumsi',look:'siti',x:27.1,z:-5.6,fx:1,fz:0,still:true,pitch:560,talk:n=>W.story.talk.siti(n)});
    S.salsa=N({id:23,key:'salsa',name:'Salsa',role:'Anak Tamu',look:'anak2',x:10.5,z:4.5,fx:-1,fz:0,wander:3,scale:0.78,pitch:800,talk:n=>W.story.talk.salsa(n)});
    S.indoor=true;   /* suasana sepi: tanpa angin, burung, jangkrik; hanya percikan air mancur yang pelan (dan dentingan piring yang jarang) */
    S.amb=[{name:'trickle',x:0,z:26,R:11,every:[0.7,1.5]},{name:'clink',x:-28,z:-3,R:14,every:[22,40]},{name:'clink',x:28,z:-3,R:14,every:[26,44]}];
    /* ---------- pintu ruang: terkunci sampai tamu mendaftar & memilih ruangnya ---------- */
    S.gates={};
    [['pria',-14],['wanita',14]].forEach(p=>{S.gates[p[0]]=W.addOBB(S,p[1],14,3.3,0.8,0,true);});
    S.ups.push(()=>{const st=W.story&&W.story.state;if(!st)return;S.gates.pria.enabled=st.side!=='pria';S.gates.wanita.enabled=st.side!=='wanita';});
    S.exits.push({x:-14,z:16.4,r:3.2,show:false,arrow:false,go:()=>W.story.doorBump('pria')});
    S.exits.push({x:14,z:16.4,r:3.2,show:false,arrow:false,go:()=>W.story.doorBump('wanita')});
    /* ---------- interaksi ---------- */
    S.interacts.push({x:-3.2,z:19.6,r:1.9,label:'Tulis di Buku Tamu',act:()=>W.story.act.guestbook()});
    S.interacts.push({x:-26.6,z:-23.5,r:2.8,label:'Berfoto bersama',act:()=>W.story.act.photo()});
    S.interacts.push({x:26.4,z:-19.5,r:2.8,label:'Berfoto bersama',act:()=>W.story.act.photo()});
    S.interacts.push({x:0,z:31.5,r:2.4,label:'Berfoto di gapura bunga',act:()=>W.story.act.photo()});
    S.mini={x0:-32,x1:32,z0:-32,z1:44,bg:'#efe6d2',shapes:[
      {t:'r',x:0,z:29,w:64,h:30,col:'#e4d6b4'},{t:'c',x:0,z:26,r:4.4,col:'#7fcbe0'},{t:'r',x:0,z:17.9,w:10.5,h:1.2,col:'#8a6a4a'},
      {t:'r',x:-16,z:-24.5,w:27,h:14,col:'#a9d2bd'},{t:'r',x:16,z:-24.5,w:27,h:14,col:'#efb9c9'},
      {t:'r',x:-16,z:-1,w:30,h:30,col:'#e7f0e7'},{t:'r',x:16,z:-1,w:30,h:30,col:'#fbe9ee'},
      {t:'r',x:0,z:-1.5,w:0.9,h:31,col:'#b9923a'},{t:'r',x:-14,z:3,w:3.6,h:34,col:'#2f7a64'},{t:'r',x:14,z:3,w:3.6,h:34,col:'#c9688a'}]};
  }
};
/* papan kecil di atas meja penerima tamu (buku tamu) */
function hangBoardFree(S,g,x){
  const t=new THREE.Mesh(new THREE.PlaneGeometry(2.0,0.6),new THREE.MeshBasicMaterial({map:nameTex(200,60,'Buku Tamu',null,{c1:'#fbf6ec',c2:'#efe2c6',fg:'#3b2c48'}),side:THREE.DoubleSide}));t.position.set(x,1.75,0.1);g.add(t);
  box(g,0.06,0.5,0.06,GOLD(),x,1.4,0.1);
}
function hangBoardW(S,x,z,rot,l1,l2){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;S.g.add(g);
  const t=new THREE.Mesh(new THREE.PlaneGeometry(3.0,0.9),new THREE.MeshBasicMaterial({map:nameTex(300,90,l1,l2,{c1:'#fbf6ec',c2:'#efe2c6',fg:'#3b2c48',fg2:'#8a6b22'}),side:THREE.DoubleSide}));t.position.set(0,3.5,0);g.add(t);
  box(g,0.06,1.4,0.06,GOLD(),-1.6,2.8,0);box(g,0.06,1.4,0.06,GOLD(),1.6,2.8,0);
}
})();
