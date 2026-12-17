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
  const gold=mat('#d9b95a'),wood=mat('#fbf6ec');
  box(g,0.3,h,0.3,wood,-w/2,h/2,0);box(g,0.3,h,0.3,wood,w/2,h/2,0);
  const arc=new THREE.Mesh(new THREE.TorusGeometry(w/2,0.16,6,18,Math.PI),gold);arc.position.y=h;g.add(arc);
  const fl=[],pal=opt.pal||['#f7b8c9','#fbf6ec','#f08aa6','#9fc8a2','#fff2c4'];
  for(let i=0;i<22;i++){const a=Math.PI*i/21;fl.push({x:Math.cos(a)*w/2,y:h+Math.sin(a)*w/2,z:((i*7)%5-2)*0.05,c:i});}
  for(let i=0;i<8;i++){fl.push({x:-w/2+((i%2)*0.12),y:0.6+i*(h/8),z:0.1,c:i+3});fl.push({x:w/2-((i%2)*0.12),y:0.6+i*(h/8),z:0.1,c:i+5});}
  W.inst({g,glows:[]},new THREE.IcosahedronGeometry(0.2,0),mat(0xffffff),fl,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);d.scale.setScalar(0.8+((p.c*37)%5)/10);im.setColorAt(i,c.set(pal[p.c%pal.length]));});
  [-1,1].forEach(sg=>W.addCircle(S,x+sg*(w/2)*Math.cos(rot),z-sg*(w/2)*Math.sin(rot),0.22));   /* tiang gerbang bunga padat */
  return g;
}

/* =======================================================================
   BAB 1 — GERBANG WALIMAH
   ======================================================================= */
W.scenes.gate={
  chapterTitle:'Gerbang Walimah',card:['','Gerbang Walimah','Jalan menuju hari bahagia'],hourBefore:3,
  spawn:{x:0,z:30,yaw:0},camDist:14.5,menuOrbit:34,menuHeight:13,menuCenter:{x:0,z:-4},
  build(S){
    const rng=mulberry32(11);
    const roadX=z=>Math.sin((z+18)*0.07)*3.0*sstep(-16,12,z);
    const road=[];for(let z=64;z>=-19;z-=3)road.push([roadX(z),z]);
    const flats=[{x:0,z:-11,r:9,b:5},{x:-10,z:-10,r:6,b:5},{x:-22,z:31,r:10,b:8},{x:13,z:-8,r:3,b:3}];
    S.H=(x,z)=>{
      const pd=pathDist(road,x,z);let m=Math.min(flatMask(flats,x,z),sstep(2.4,7.5,pd));
      const hills=(fbm(x*0.03+10,z*0.03+10)-0.5)*14+(fbm(x*0.09+50,z*0.09+50)-0.5)*2.2;
      return hills*m+edgeRise(x,z,0,12,48,32,36);
    };
    S.bounds={x0:-46,x1:46,z0:-28,z1:62};S.fog={near:42,far:160};
    S.floorKind=(x,z)=>(Math.hypot(x,z+11)<8.5?'stone':'grass');
    S.petals=['#fbd5df','#ffffff','#f7b8c9'];
    W.terrain(S,{size:150,seg:75,color:(x,z,h,c)=>{
      grassCol(c,x,z,h);
      const pd=pathDist(road,x,z);c.lerp(cPath,(1-sstep(1.6,2.7,pd))*0.92);
      c.lerp(cPlaza,1-sstep(6.8,8.6,Math.hypot(x,z+11)));
    }});
    S.treeCx=0;S.treeCz=14;S.treeR=62;S.treeR0=6;
    const nogo=(x,z)=>pathDist(road,x,z)>5&&Math.hypot(x,z+11)>11&&Math.hypot(x+22,z-31)>11&&Math.hypot(x+10,z+10)>8&&z>-27&&z<66&&Math.abs(x)<64;
    addTrees(S,makeTrees(S,rng,Math.round(70*K()),(x,z)=>nogo(x,z)&&(Math.abs(x)>9||z>30||z<-22),0.18));
    S.flowCx=0;S.flowCz=14;S.flowW=90;S.flowD=88;
    addFlowers(S,makeFlowers(S,rng,Math.round(230*K()),(x,z)=>pathDist(road,x,z)>3.4&&Math.hypot(x,z+11)>9&&z<60&&Math.hypot(x+10,z+10)>7));
    addRocks(S,scatter(rng,Math.round(14*K()),()=>{const x=(rng()-0.5)*90,z=-20+rng()*80;if(!nogo(x,z))return null;const h=S.H(x,z);return h>12?null:{x,z,h,s:0.5+rng()*1.1,ry:rng()*6};}));

    /* ---------- gapura / gerbang ---------- */
    const GZ=-18,gg=new THREE.Group();gg.position.set(0,0,GZ);S.g.add(gg);
    const stone=mat('#efe6d2'),stoneD=mat('#cdbf9f'),gold=mat('#d9b95a'),woodM=mat('#8a5a3a');
    [-3.7,3.7].forEach(px=>{
      box(gg,2.0,0.5,2.0,stoneD,px,0.25,0);box(gg,1.5,5.4,1.5,stone,px,3.1,0);box(gg,1.8,0.3,1.8,stoneD,px,5.95,0);
      const cap=new THREE.Mesh(new THREE.ConeGeometry(1.1,1.0,4),gold);cap.rotation.y=Math.PI/4;cap.position.set(px,6.6,0);gg.add(cap);
      const ball=new THREE.Mesh(new THREE.SphereGeometry(0.28,10,8),gold);ball.position.set(px,7.3,0);gg.add(ball);
      for(let i=0;i<6;i++)box(gg,1.62,0.08,1.62,stoneD,px,1.2+i*0.8,0);
      W.addCircle(S,px,GZ,1.05);
    });
    box(gg,9.4,0.9,1.3,stone,0,6.2,0);box(gg,9.7,0.25,1.66,gold,0,6.75,0);box(gg,9.7,0.25,1.66,gold,0,5.75,0);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(3.4,0.2,6,20,Math.PI),gold);arch.position.set(0,5.7,0.0);gg.add(arch);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(6.2,1.7),new THREE.MeshBasicMaterial({map:signTex(620,170,"Walimatul 'Urs",CFG.pria.panggilan+'  &  '+CFG.wanita.panggilan),side:THREE.DoubleSide}));
    sign.position.set(0,8.0,0.05);gg.add(sign);box(gg,0.14,0.95,0.14,woodM,-2.6,6.675,0);box(gg,0.14,0.95,0.14,woodM,2.6,6.675,0);   /* tiang berhenti tepat di bawah papan */
    /* rangkaian bunga di gapura */
    const garland=[];for(let i=0;i<40;i++){const a=Math.PI*i/39;garland.push({x:Math.cos(a)*3.4,y:5.7+Math.sin(a)*3.4,z:0.12,c:i});}
    for(let i=0;i<14;i++){garland.push({x:-3.7+((i%2)*0.2),y:1+i*0.38,z:0.9,c:i+2});garland.push({x:3.7-((i%2)*0.2),y:1+i*0.38,z:0.9,c:i+4});}
    const fpal=['#f7b8c9','#fbf6ec','#f08aa6','#9fc8a2','#fff2c4'];
    W.inst({g:gg},new THREE.IcosahedronGeometry(0.22,0),mat(0xffffff),garland,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);d.scale.setScalar(0.8+((p.c*29)%5)/9);im.setColorAt(i,c.set(fpal[p.c%fpal.length]));});
    /* daun pintu */
    const leaves=[];
    [-1,1].forEach(sd=>{
      const piv=new THREE.Group();piv.userData.dyn=true;piv.position.set(sd*3.0,0,0);gg.add(piv);
      const lf=new THREE.Group();lf.position.set(-sd*1.5,0,0);piv.add(lf);
      box(lf,3.0,4.2,0.14,woodM,0,2.3,0);box(lf,2.7,0.12,0.24,gold,0,1.0,0);box(lf,2.7,0.12,0.24,gold,0,3.5,0);
      for(let i=0;i<5;i++)box(lf,0.1,4.0,0.3,mat('#6e4528'),-1.2+i*0.6,2.3,0);
      box(lf,0.3,0.3,0.3,gold,-sd*1.2,2.2,0.15);
      leaves.push({piv,sd,ang:0,vel:0});
    });
    const doorCol=W.addOBB(S,0,GZ,3.0,0.25,0,true);
    S.gate={leaves,col:doorCol,target:0};
    S.ups.push((dt)=>{leaves.forEach(l=>{const tg=S.gate.target*l.sd*-1*1.45;const acc=-60*(l.ang-tg)-9*l.vel;l.vel+=acc*dt;l.ang+=l.vel*dt;l.piv.rotation.y=l.ang;});doorCol.enabled=Math.abs(leaves[0].ang)<0.9;});
    /* pagar */
    fence(S,4.8,GZ,46.5,GZ);fence(S,-4.8,GZ,-46.5,GZ);   /* sampai batas dunia: tidak bisa memutar lewat ujung pagar */
    /* di balik gerbang: pohon sakura dan taman, sebagai bocoran */
    S.petals=['#fbd5df','#ffffff','#f7b8c9'];
    const beyond=[];for(let i=0;i<14;i++){const x=-32+i*4.8+rnd(-1,1),z=-26-rnd(0,4);beyond.push({x,z,h:S.H(x,z),s:1.0+rnd(0,0.5),type:i%2?2:1,v:rng(),ry:rng()*6});}
    addTrees(S,beyond);

    /* ---------- pos jaga ---------- */
    houseBox(S,-10.5,-10,5.2,4.4,3.0,0.5,'#f3e2c0','#b8654a');
    /* sumur */
    {const g=new THREE.Group();g.position.set(13,S.H(13,-8),-8);S.g.add(g);
      const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.1,0.9,10),mat('#bdb6a6'));ring.position.y=0.45;g.add(ring);
      const wt=new THREE.Mesh(new THREE.CircleGeometry(0.85,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2f6a94}));wt.position.y=0.7;g.add(wt);
      box(g,0.15,2.2,0.15,woodM,-0.95,1.5,0);box(g,0.15,2.2,0.15,woodM,0.95,1.5,0);
      const rr=new THREE.Mesh(new THREE.ConeGeometry(1.7,1.0,4),mat('#b8654a'));rr.rotation.y=Math.PI/4;rr.position.y=2.9;g.add(rr);
      W.addCircle(S,13,-8,1.2);}
    /* lampu, bunting, papan */
    for(let z=52;z>=-6;z-=14){lamp(S,roadX(z)-3.6,z);lamp(S,roadX(z)+3.6,z+3);}
    [30,6].forEach(z=>{const rx=roadX(z),y1=post(S,rx-6.2,z,4.6,'#f4efe4'),y2=post(S,rx+6.2,z,4.6,'#f4efe4');bunting(S,{x:rx-6.2,y:y1,z},{x:rx+6.2,y:y2,z},14,0.9);});
    {const bx=roadX(36)+5.5,g=new THREE.Group();g.position.set(bx,S.H(bx,36),36);g.rotation.y=-0.35;S.g.add(g);
      hangBoard(g,{S,w:2.8,h:1.3,y:2.0,tex:signTex(280,130,'Selamat Datang','Menuju Walimah  ➜',{}),postM:woodM,bottom:-0.1,top:3.0});}
    /* palang iklan di dekat titik awal. Bawaan: hanya tampil di halaman DEMO (alamat /templates/...), tidak di undangan pelanggan.
       Bisa dipaksa lewat config.js -> iklan: { tampil: true|false, judul: '...', ikuti: '...' } */
    {const IK=Object.assign({judul:'Darul Istifadah Wal Ifadah',ikuti:'Follow us'},CFG.iklan||{});
      const demo=/\/templates\//.test(location.pathname),on=typeof IK.tampil==='boolean'?IK.tampil:demo;
      if(on){
        const tex=canvasTex(1040,600,(x,w,h)=>{
          x.fillStyle='#ffffff';x.fillRect(0,0,w,h);
          x.strokeStyle='#1f64d6';x.lineWidth=14;x.strokeRect(16,16,w-32,h-32);x.lineWidth=3;x.strokeRect(36,36,w-72,h-72);
          x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1f64d6';
          const words=String(IK.judul).trim().split(/\s+/),half=Math.ceil(words.length/2);   /* judul dipecah dua baris agar hurufnya besar */
          const l1=words.slice(0,half).join(' '),l2=words.slice(half).join(' ');
          textFit(x,l1,w/2,l2?h*0.25:h*0.36,w*0.84,'700 {s}px "Poppins","Segoe UI",Arial,sans-serif',h*0.27);
          if(l2)textFit(x,l2,w/2,h*0.50,w*0.84,'700 {s}px "Poppins","Segoe UI",Arial,sans-serif',h*0.27);
          x.fillStyle='#c9a24b';x.fillRect(w*0.3,h*0.69,w*0.4,5);
          x.fillStyle='#3b2c48';textFit(x,IK.ikuti,w/2,h*0.82,w*0.6,'600 {s}px "Poppins","Segoe UI",Arial,sans-serif',h*0.12);
        });
        /* palang melintang tinggi di atas jalan: pemain lewat di bawahnya, tulisan terlihat sejak awal perjalanan */
        const ax=1.5,az=10,g=new THREE.Group();g.position.set(ax,S.H(ax,az),az);S.g.add(g);
        hangBoard(g,{S,w:6.2,h:3.2,y:5.8,tex,postM:woodM,bottom:-0.1,top:7.8});
      }}
    /* tumpukan jerami dan kereta untuk suasana desa */
    {const hs=[[-30,6],[-33,9],[-27,10]];hs.forEach(([x,z])=>{const h=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.15,1.1,8),mat('#e2c26a'));h.position.set(x,S.H(x,z)+0.55,z);S.g.add(h);W.addCircle(S,x,z,1.1,1.1);});}

    /* ---------- NPC ---------- */
    S.salim=W.addNPC(S,{id:1,key:'salim',name:'Pak Salim',role:'Penjaga Gerbang',look:'salim',x:3.6,z:-13.6,fx:-0.15,fz:1,pitch:430,talk:n=>W.story.talk.salim(n)});
    S.dito=W.addNPC(S,{id:2,key:'dito',name:'Dito',role:'Anak Pak Salim',look:'dito',x:-17,z:27,fx:1,fz:0,wander:6,scale:0.8,pitch:760,talk:n=>W.story.talk.dito(n)});
    S.tamuG=W.addNPC(S,{id:3,key:'wati',name:'Bu Wati',role:'Tamu',look:'tamu2',x:-5.5,z:12,fx:0.6,fz:-0.8,wander:1.6,pitch:600,talk:n=>W.story.talk.wati(n)});
    /* ---------- hewan ---------- */
    S.rabbits=[];
    for(let i=0;i<5;i++){const a=i*1.3,r=3+rnd(0,6);S.rabbits.push(W.addMob(S,{kind:'rabbit',variant:i,x:-22+Math.cos(a)*r,z:31+Math.sin(a)*r,hx:-22,hz:31,r:11,pettable:true,onPet:m=>W.story.onPetRabbit(m)}));}
    for(let i=0;i<Math.round(3*K());i++)W.addMob(S,{kind:'bird',variant:i,x:rnd(-10,10),z:rnd(0,30),hx:rnd(-8,8),hz:rnd(5,25),r:rnd(8,16)});
    for(let i=0;i<Math.round(7*K());i++){const hx=rnd(-30,30),hz=rnd(0,50);W.addMob(S,{kind:'butterfly',x:hx,z:hz,hx,hz,r:7,tint:pick(['#ffd1e0','#ffe9a8','#cfe6ff','#e6d2ff','#ffffff'])});}

    /* ---------- interaksi & pintu keluar ---------- */
    S.interacts.push({x:0,z:-15.2,r:3.6,label:()=>W.story.gateLabel(),enabled:()=>!W.story.state.gateOpen,act:()=>W.story.act.gate()});
    S.exits.push({x:0,z:-24.5,r:2.6,show:false,enabled:()=>W.story.state.gateOpen,locked:()=>!W.story.state.gateOpen,go:()=>W.story.exit('gate')});
    S.mini={x0:-46,x1:46,z0:-28,z1:62,bg:'#78bf66',shapes:[{t:'r',x:0,z:17,w:5,h:84,col:'#dcc79c'},{t:'c',x:0,z:-11,r:8,col:'#e9dfc8'},{t:'r',x:-10.5,z:-10,w:5.2,h:4.4,col:'#b8654a'},{t:'c',x:-22,z:31,r:10,col:'#8fd16c'},{t:'r',x:0,z:-18,w:9.4,h:1.6,col:'#d9b95a'}]};
  }
};

/* =======================================================================
   BAB 2 — TAMAN KELINCI
   ======================================================================= */
W.scenes.garden={
  chapterTitle:'Taman Kelinci',card:['','Taman Kelinci','Tempat bunga dan kelinci bermain'],hourBefore:2,
  spawn:{x:0,z:54,yaw:0},camDist:14.5,menuOrbit:34,menuHeight:13,
  build(S){
    const rng=mulberry32(23);
    const way=[[0,60],[-6,42],[8,24],[2,8],[-10,-8],[-4,-26],[6,-42],[0,-58]];
    const PO={x:-27,z:10,R:11};
    const SAUNG={x:29,z:-14};
    const FALLS={x:43.5,z:-38.5};   /* jalan setapak ke Air Terjun */
    const flats=[{x:SAUNG.x,z:SAUNG.z,r:6.5,b:4},{x:16,z:21,r:5,b:4},{x:-34,z:-34,r:4,b:3},{x:30,z:18,r:4,b:3},{x:FALLS.x-1.5,z:FALLS.z+2,r:5.5,b:6},{x:-13.5,z:-26,r:3.4,b:3.5}];   /* tempat piknik: tanah rata supaya tikar dan keranjang tidak miring/melayang */
    const stairH=0.35;
    S.H=(x,z)=>{
      const pd=pathDist(way,x,z);let m=Math.min(flatMask(flats,x,z),sstep(2.4,8,pd));
      const hills=(fbm(x*0.028+30,z*0.028+30)-0.5)*13+(fbm(x*0.09+60,z*0.09+60)-0.5)*2.2;
      let h=hills*m+edgeRise(x,z,0,0,56,34,34);
      const pd2=Math.hypot(x-PO.x,z-PO.z);h-=0.95*(1-sstep(PO.R-5.5,PO.R+0.4,pd2));
      if(Math.abs(x-SAUNG.x)<4.2&&Math.abs(z-SAUNG.z)<4.2)h=Math.max(h,stairH);
      if(x<-15.5&&x>-23.5&&Math.abs(z-PO.z)<1.3)h=Math.max(h,0.14);          /* dermaga */
      return h;
    };
    S.waterY=-0.18;S.inWater=(x,z)=>Math.hypot(x-PO.x,z-PO.z)<PO.R-0.5&&S.H(x,z)<-0.25;
    S.amb=[{name:'lap',x:PO.x,z:PO.z,R:34,every:[1.8,3.4]},{name:'creak',x:-34,z:-34,R:26,every:[3,6]},{name:'creak',x:30,z:18,R:18,every:[3.5,7]},{name:'windchime',x:16.2,z:19.4,R:22,every:[6,12]}];   /* kolam, kincir, ayunan, kios bunga */
    S.bounds={x0:-54,x1:54,z0:-60,z1:62};S.fog={near:44,far:165};
    S.floorKind=(x,z)=>S.inWater(x,z)?'water':(Math.abs(x-SAUNG.x)<4.5&&Math.abs(z-SAUNG.z)<4.5||(x<-15.5&&x>-23.5&&Math.abs(z-PO.z)<1.6))?'wood':'grass';
    S.petals=['#fbd5df','#ffffff','#f7b8c9','#fff2c4'];
    W.terrain(S,{size:150,seg:75,color:(x,z,h,c)=>{
      grassCol(c,x,z,h);
      const pd=pathDist(way,x,z);c.lerp(cPath,(1-sstep(1.7,2.8,pd))*0.9);
      const pd2=Math.hypot(x-PO.x,z-PO.z);if(pd2<PO.R+1.5){c.lerp(new THREE.Color('#d9c894'),sstep(PO.R+1.2,PO.R-1.5,pd2)*0.8);c.lerp(new THREE.Color('#3f6f86'),sstep(PO.R-3,PO.R-7,pd2));}
    }});
    S.treeCx=0;S.treeCz=0;S.treeR=64;S.treeR0=10;
    const clear=(x,z)=>pathDist(way,x,z)>4.5&&Math.hypot(x-PO.x,z-PO.z)>PO.R+2&&Math.hypot(x-SAUNG.x,z-SAUNG.z)>9&&Math.hypot(x-16,z-21)>8&&Math.hypot(x+34,z+34)>7&&Math.hypot(x-30,z-18)>7&&Math.hypot(x+13.5,z+26)>5.5&&Math.hypot(x-FALLS.x,z-FALLS.z)>9&&Math.abs(x)<60&&z>-62&&z<64;
    addTrees(S,makeTrees(S,rng,Math.round(64*K()),clear,0.3));
    S.flowCx=0;S.flowCz=0;S.flowW=104;S.flowD=116;
    addFlowers(S,makeFlowers(S,rng,Math.round(420*K()),(x,z)=>pathDist(way,x,z)>3&&Math.hypot(x-PO.x,z-PO.z)>PO.R+1.5&&Math.hypot(x-SAUNG.x,z-SAUNG.z)>7&&Math.hypot(x-16,z-21)>6&&Math.hypot(x-FALLS.x,z-FALLS.z)>6&&Math.hypot(x+13.5,z+26)>3.5));
    addRocks(S,scatter(rng,Math.round(10*K()),()=>{const x=(rng()-0.5)*100,z=(rng()-0.5)*110;if(!clear(x,z))return null;const h=S.H(x,z);return h>12?null:{x,z,h,s:0.5+rng()*1.1,ry:rng()*6};}));

    /* ---------- kolam ---------- */
    water(S,PO.x,PO.z,PO.R+0.3,S.waterY);
    {const lp=[];for(let i=0;i<9;i++){const a=rng()*6.28,r=2+rng()*6;lp.push({x:PO.x+Math.cos(a)*r,z:PO.z+Math.sin(a)*r,s:0.6+rng()*0.5});}
      W.inst(S,new THREE.CircleGeometry(0.8,8).rotateX(-Math.PI/2),mat('#4fa05a'),lp,(p,d)=>{d.position.set(p.x,S.waterY+0.03,p.z);d.scale.setScalar(p.s);});
      const lo=[];for(let i=0;i<5;i++){const a=rng()*6.28,r=2+rng()*6;lo.push({x:PO.x+Math.cos(a)*r,z:PO.z+Math.sin(a)*r});}
      W.inst(S,new THREE.IcosahedronGeometry(0.2,0),mat('#ffd1e0'),lo,(p,d)=>{d.position.set(p.x+0.15,S.waterY+0.1,p.z+0.1);});
      const rd=[];for(let i=0;i<24;i++){const a=rng()*6.28,r=PO.R-1+rng()*1.4;rd.push({x:PO.x+Math.cos(a)*r,z:PO.z+Math.sin(a)*r,s:0.8+rng()*0.8});}
      W.inst(S,new THREE.ConeGeometry(0.08,1.4,4).translate(0,0.7,0),mat('#5a9a3f'),rd,(p,d)=>{d.position.set(p.x,S.H(p.x,p.z),p.z);d.scale.setScalar(p.s);});}
    /* dermaga */
    {const dk=new THREE.Group();dk.position.set(-19.5,0.14,PO.z);S.g.add(dk);const wd=mat('#a2714a');
      for(let i=0;i<8;i++)box(dk,0.9,0.12,2.6,wd,-3.8+i*1.0,0,0);
      [[-3.8,1.2],[-3.8,-1.2],[3.2,1.2],[3.2,-1.2]].forEach(p=>box(dk,0.22,1.2,0.22,mat('#6e4528'),p[0],-0.4,p[1]));
      W.addMobOBB(S,-19.8,PO.z,3.95,1.35,0);}   /* bebek berputar balik di depan dermaga, tidak berenang menembus papan */
    /* ikan koi (tampak atas) */
    const koiTex=canvasTex(64,24,(x)=>{x.fillStyle='#ff8a3c';x.beginPath();x.ellipse(28,12,24,8,0,0,6.283);x.fill();x.fillStyle='#fff6ee';x.beginPath();x.ellipse(24,12,9,6,0,0,6.283);x.fill();x.fillStyle='#ff8a3c';x.beginPath();x.moveTo(52,12);x.lineTo(63,4);x.lineTo(63,20);x.closePath();x.fill();});
    const koi=[];for(let i=0;i<Math.round(5*K());i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:koiTex,transparent:true,alphaTest:0.4,depthWrite:false}));m.userData.dyn=true;m.position.y=S.waterY-0.22;S.g.add(m);koi.push({m,a:rng()*6.28,r:2+rng()*5.5,sp:(0.25+rng()*0.25)*(rng()<0.5?1:-1)});}
    S.ups.push((dt)=>{koi.forEach(k=>{k.a+=k.sp*dt;k.m.position.x=PO.x+Math.cos(k.a)*k.r;k.m.position.z=PO.z+Math.sin(k.a)*k.r;k.m.rotation.y=-k.a+(k.sp>0?-Math.PI/2:Math.PI/2);});});
    for(let i=0;i<3;i++)W.addMob(S,{kind:'duck',variant:i%2,x:PO.x,z:PO.z,cx:PO.x,cz:PO.z,hx:PO.x,hz:PO.z,r:3.5+i*1.9,water:S.waterY,shadow:0.4});

    /* ---------- saung (gazebo) ---------- */
    {const g=new THREE.Group();g.position.set(SAUNG.x,0,SAUNG.z);S.g.add(g);const wd=mat('#9a6a44'),wd2=mat('#6e4528');
      box(g,9.4,0.45,9.4,wd,0,stairH-0.155,0);for(let i=-4;i<=4;i++)box(g,0.06,0.05,9.4,wd2,i*1.0,stairH+0.095,0);
      [[-4,-4],[4,-4],[-4,4],[4,4]].forEach(p=>{box(g,0.4,4.4,0.4,wd2,p[0],2.5,p[1]);W.addCircle(S,SAUNG.x+p[0],SAUNG.z+p[1],0.4);});
      [[0,-4,4.3,0.12],[-4,0,0.12,4.3],[4,0,0.12,4.3]].forEach(r=>W.addOBB(S,SAUNG.x+r[0],SAUNG.z+r[1],r[2],r[3],0,true));   /* susuran kayu: padat (sisi depan terbuka) */
      const rf=new THREE.Mesh(new THREE.ConeGeometry(7.4,3.2,4),mat('#cfae6a'));rf.rotation.y=Math.PI/4;rf.position.y=6.3;g.add(rf);
      box(g,8.6,0.12,0.2,wd2,0,2.0,-4);box(g,0.2,0.12,8.6,wd2,-4,2.0,0);box(g,0.2,0.12,8.6,wd2,4,2.0,0);box(g,8.6,0.7,0.12,wd,0,0.9,-4);
      box(g,0.12,0.7,8.6,wd,-4,0.9,0);box(g,0.12,0.7,8.6,wd,4,0.9,0);
      for(let i=0;i<9;i++){W.glow(S,SAUNG.x-4+i*1,S.H(SAUNG.x,SAUNG.z)+4.3,SAUNG.z+4.1,0xffd98a,1.8,{base:0.7,flick:5});}
      const cu=box(g,3.4,0.25,1.6,mat('#d98aa0'),-1.5,0.55,-2.6);box(g,3.3,0.6,0.2,mat('#c97a90'),-1.5,0.95,-3.32);W.addOBB(S,SAUNG.x-1.5,SAUNG.z-2.6,1.7,0.8,0,true,0.68-S.H(SAUNG.x-1.5,SAUNG.z-2.6));}
    /* ---------- kios bunga ---------- */
    {const g=new THREE.Group();g.position.set(16,S.H(16,21),21);g.rotation.y=Math.PI*0.05;S.g.add(g);const wd=mat('#9a6a44');
      box(g,4.6,1.0,1.4,wd,0,0.5,0.4);box(g,4.8,0.12,1.7,mat('#7a5233'),0,1.05,0.4);
      [-2.2,2.2].forEach(x=>box(g,0.16,3.4,0.16,wd,x,1.7,1.0));
      const aw=new THREE.Mesh(new THREE.BoxGeometry(5.0,0.12,2.4),mat('#f4efe4'));aw.position.set(0,3.4,0.6);aw.rotation.x=0.18;g.add(aw);
      for(let i=0;i<8;i++)box(g,0.62,0.13,2.45,mat(i%2?'#f7b8c9':'#fbf6ec'),-2.2+i*0.63,3.42,0.6).rotation.x=0.18;
      const fl=[];const cp=['#ff8fb0','#ffd84d','#ffffff','#c9a5ff','#ffae5c','#f08aa6'];for(let i=0;i<30;i++)fl.push({x:-2+(i%10)*0.45,y:1.35+((i*7)%4)*0.1,z:0.7+((i>>3)%3)*0.35,c:i});
      W.inst({g},new THREE.IcosahedronGeometry(0.2,0),mat(0xffffff),fl,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);im.setColorAt(i,c.set(cp[p.c%cp.length]));});
      g.updateMatrixWorld(true);
      for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.28,0.45,8),mat('#b5683f'));b.position.set(-2.8+i*0.1,0.23,1.6+i*0.55);g.add(b);
        const pw=g.localToWorld(b.position.clone());W.addCircle(S,pw.x,pw.z,0.36,0.45);}   /* pot padat, bisa dipijak */
      W.addOBB(S,16,21.4,2.5,0.9,Math.PI*0.05,true,1.11);}   /* meja kios: bisa dipijak */
    /* ---------- kincir angin ---------- */
    {const g=new THREE.Group();g.position.set(-34,S.H(-34,-34),-34);S.g.add(g);
      const tw=new THREE.Mesh(new THREE.CylinderGeometry(1.4,2.2,9,8),mat('#efe6d2'));tw.position.y=4.5;g.add(tw);
      const rf=new THREE.Mesh(new THREE.ConeGeometry(2.0,2.4,8),mat('#b8654a'));rf.position.y=10.2;g.add(rf);
      box(g,0.9,1.5,0.12,mat('#8a5a3a'),0,0.8,2.0);
      const hub=new THREE.Group();hub.userData.dyn=true;hub.position.set(0,8.6,1.8);g.add(hub);
      for(let i=0;i<4;i++){const bl=new THREE.Group();bl.rotation.z=i*Math.PI/2;hub.add(bl);box(bl,0.25,7,0.12,mat('#8a5a3a'),0,3.7,0);box(bl,1.5,3.6,0.08,mat('#fbf6ec'),0.85,4.6,0);}
      S.ups.push((dt)=>{hub.rotation.z+=dt*0.7;});W.addCircle(S,-34,-34,2.4);}
    /* ---------- pohon ayunan ---------- */
    {const g=new THREE.Group();g.position.set(30,S.H(30,18),18);S.g.add(g);
      const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.8,5.5,7),mat('#7a5233'));tr.position.y=2.7;g.add(tr);
      const fo=new THREE.Mesh(new THREE.IcosahedronGeometry(4.2,0),mat('#f4b9c8'));fo.position.y=7.2;fo.scale.y=0.8;g.add(fo);
      const fo2=new THREE.Mesh(new THREE.IcosahedronGeometry(2.8,0),mat('#f8cfd9'));fo2.position.set(2.2,8.4,1);g.add(fo2);
      box(g,0.12,0.12,4.2,mat('#6e4528'),2.6,5.0,0);
      const sw=new THREE.Group();sw.userData.dyn=true;sw.position.set(2.6,5.0,0);g.add(sw);
      box(sw,0.05,3.4,0.05,mat('#c9b48a'),0,-1.7,-1.0);box(sw,0.05,3.4,0.05,mat('#c9b48a'),0,-1.7,1.0);box(sw,0.5,0.1,2.3,mat('#a2714a'),0,-3.45,0);
      S.ups.push((dt,S0)=>{sw.rotation.x=Math.sin(S0.t*1.2)*0.18;});W.addCircle(S,30,18,0.9);}
    /* ---------- terowongan mawar di jalan utara ---------- */
    [[8,-34],[7.4,-38.5],[6.4,-43],[4.5,-47.5],[2,-52]].forEach((p,i)=>flowerArch(S,p[0],p[1],0.15*i-0.1,5.6,3.6));
    /* ---------- tikar piknik ---------- */
    {const pm=new THREE.Mesh(new THREE.PlaneGeometry(4.2,3.4).rotateX(-Math.PI/2),decalMat(0xf2c9cf,1));const px=-14,pz=-26;pm.position.set(px,S.H(px,pz)+0.05,pz);S.g.add(pm);
      for(let i=0;i<4;i++){const st=new THREE.Mesh(new THREE.PlaneGeometry(4.2,0.5).rotateX(-Math.PI/2),decalMat(0xfbf6ec,2));st.position.set(px,S.H(px,pz)+0.07,pz-1.35+i*0.9);S.g.add(st);}
      const bk=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.5,0.6),mat('#b5683f'));bk.position.set(px+0.9,S.H(px,pz)+0.3,pz);S.g.add(bk);W.addOBB(S,px+0.9,pz,0.47,0.32,0,true,S.H(px,pz)+0.55-S.H(px+0.9,pz));}   /* keranjang padat, bisa dipijak */
    /* ---------- lampu & bunting ---------- */
    [[-7,44],[6,26],[0,4],[-7,-14],[-2,-30]].forEach((p,i)=>lamp(S,p[0]+(i%2?3.4:-3.4),p[1]));
    /* kunang-kunang malam hari */
    S.ups.push((dt)=>{const nf=W.envC.nf;if(nf>0.45&&Math.random()<dt*5*nf*K()){const a=rnd(0,6.283),r=rnd(3,22);W.emit(0,W.pos.x+Math.cos(a)*r,S.H(W.pos.x,W.pos.z)+rnd(0.4,2.6),W.pos.z+Math.sin(a)*r,rnd(-.3,.3),rnd(-.1,.3),rnd(-.3,.3),rnd(2.5,4.5),0.5,'#e9ff9a',{a:.95,sw:0.5});}});

    /* ---------- NPC ---------- */
    S.hasan=W.addNPC(S,{id:11,key:'hasan',name:'Kakek Hasan',role:'Pencerita',look:'hasan',x:SAUNG.x+1.5,z:SAUNG.z-0.8,fx:-0.5,fz:0.85,still:true,pitch:340,talk:n=>W.story.talk.hasan(n)});
    S.hasan.y=stairH;
    S.rina=W.addNPC(S,{id:12,key:'rina',name:'Bu Rina',role:'Penjual Bunga',look:'rina',x:16.2,z:19.4,fx:0,fz:1,pitch:650,talk:n=>W.story.talk.rina(n)});
    S.bayu=W.addNPC(S,{id:13,key:'bayu',name:'Mas Bayu',role:'Tukang Kebun',look:'bayu',x:-4,z:36,fx:1,fz:0,wander:4,pitch:470,talk:n=>W.story.talk.bayu(n)});
    /* ---------- hewan ---------- */
    S.rabbits=[];
    for(let i=0;i<Math.round(6*K()+1);i++){const hub=i%2?[-14,-26]:[30,34];S.rabbits.push(W.addMob(S,{kind:'rabbit',variant:i,x:hub[0]+rnd(-4,4),z:hub[1]+rnd(-4,4),hx:hub[0],hz:hub[1],r:9,pettable:true}));}
    W.addMob(S,{kind:'cat',variant:0,x:18.5,z:23.5,hx:18.5,hz:23.5,r:4,pettable:true,name:'Kucing'});
    for(let i=0;i<Math.round(4*K());i++)W.addMob(S,{kind:'bird',variant:i+1,x:rnd(-20,20),z:rnd(-10,30),hx:rnd(-20,20),hz:rnd(-20,30),r:rnd(8,16)});
    for(let i=0;i<Math.round(9*K());i++){const hx=rnd(-40,40),hz=rnd(-40,50);W.addMob(S,{kind:'butterfly',x:hx,z:hz,hx,hz,r:8,tint:pick(['#ffd1e0','#ffe9a8','#cfe6ff','#e6d2ff','#ffffff','#ffc9a8'])});}

    /* ---------- pintu keluar ---------- */
    S.exits.push({x:0,z:-57,r:2.8,enabled:()=>W.story.state.metRina,locked:()=>!W.story.state.metRina,go:()=>W.story.exit('garden')});
    S.exits.push({x:0,z:-57,r:2.8,enabled:()=>!W.story.state.metRina,go:()=>W.story.denyExit('garden'),show:false,arrow:false});
    S.exits.push({x:0,z:60.5,r:3,show:false,back:true,go:()=>W.story.exit('gardenBack')});
    /* jalan setapak ke Air Terjun (tempat bonus untuk berenang) di sudut timur laut */
    {const g=new THREE.Group();g.position.set(41,S.H(41,-36),-36);g.rotation.y=-0.78;S.g.add(g);
      hangBoard(g,{S,w:2.4,h:0.8,y:2.2,tex:signTex(240,80,'Air Terjun','Tempat berenang'),postM:mat('#7a5233'),bottom:-0.1,top:2.8});}
    S.exits.push({x:FALLS.x,z:FALLS.z,r:3,show:false,go:()=>W.story.exit('falls')});
    S.mini={x0:-54,x1:54,z0:-60,z1:62,bg:'#78bf66',shapes:[{t:'c',x:PO.x,z:PO.z,r:PO.R,col:'#3f8ab8'},{t:'r',x:SAUNG.x,z:SAUNG.z,w:9,h:9,col:'#a2714a'},{t:'r',x:16,z:21,w:5,h:2,col:'#f7b8c9'},{t:'c',x:-34,z:-34,r:3,col:'#efe6d2'}]
      .concat(way.slice(0,-1).map((p,i)=>({t:'r',x:(p[0]+way[i+1][0])/2,z:(p[1]+way[i+1][1])/2,w:4,h:Math.hypot(way[i+1][0]-p[0],way[i+1][1]-p[1])+1,col:'#dcc79c'})))};
  }
};

/* =======================================================================
   BAB 3 — HALAMAN WALIMAH
   ======================================================================= */
W.scenes.yard={
  chapterTitle:'Halaman Walimah',card:['','Halaman Walimah','Para tamu mulai berdatangan'],hourBefore:1,
  spawn:{x:0,z:36,yaw:0},camDist:14,menuOrbit:36,menuHeight:14,menuCenter:{x:0,z:-4},
  build(S){
    const rng=mulberry32(37);
    const flats=[{x:0,z:0,r:34,b:12}];
    S.H=(x,z)=>{const m=flatMask(flats,x,z);return ((fbm(x*0.03+80,z*0.03+80)-0.5)*9+(fbm(x*0.09,z*0.09)-0.5)*1.5)*m+edgeRise(x,z,0,2,46,30,32);};
    S.bounds={x0:-42,x1:42,z0:-30,z1:42};S.fog={near:46,far:165};
    S.floorKind=(x,z)=>(Math.abs(x)<2.4&&z<38?'carpet':'grass');
    S.petals=['#fbd5df','#ffffff','#f7b8c9','#fff2c4'];
    W.terrain(S,{size:150,seg:75,color:(x,z,h,c)=>{
      grassCol(c,x,z,h);
      const onC=Math.abs(x)<4&&z<40&&z>-24;c.lerp(cPlaza,onC?0.85:0);
      if(Math.hypot(x,z+27)<14)c.lerp(cPlaza,0.9);
    }});
    /* karpet */
    strip(S,0,3.4,-24,40,0.07,0xb04a58,1);[-1.45,1.45].forEach(x=>strip(S,x,0.25,-24,40,0.09,0xe8cd82,2));
    S.treeCx=0;S.treeCz=0;S.treeR=48;S.treeR0=18;
    addTrees(S,makeTrees(S,rng,Math.round(54*K()),(x,z)=>Math.abs(x)>11||z<-30||z>40,0.3));
    S.flowCx=0;S.flowCz=5;S.flowW=80;S.flowD=76;
    addFlowers(S,makeFlowers(S,rng,Math.round(160*K()),(x,z)=>Math.abs(x)>6&&Math.hypot(x,z+27)>16&&!(Math.abs(x+13)<5&&Math.abs(z-3)<5)));

    /* ---------- tenda utama ---------- */
    {const g=new THREE.Group();g.position.set(0,S.H(0,-27),-27);S.g.add(g);
      const cl=mat('#fbf6ec'),sage=mat('#8fb894'),gold=mat('#d9b95a');
      box(g,25.8,0.3,17.8,mat('#e9dfc8'),0,0.05,0);
      [[-12,-8],[12,-8],[-12,8],[12,8],[-12,0],[12,0]].forEach(p=>{box(g,0.5,6,0.5,gold,p[0],3,p[1]);W.addCircle(S,p[0],-27+p[1],0.45);});
      const rf=new THREE.Mesh(new THREE.ConeGeometry(18.5,6.2,4),mat('#fbf6ec',{side:THREE.DoubleSide}));   /* DoubleSide: dari dalam tenda atapnya terlihat, bukan langit kosong */rf.rotation.y=Math.PI/4;rf.position.y=9.1;rf.scale.set(1,1,0.72);g.add(rf);
      {const ln=new THREE.Mesh(new THREE.ConeGeometry(18.5,6.2,4),ceilingCloth());ln.rotation.y=Math.PI/4;ln.position.y=9.0;ln.scale.set(0.975,0.975,0.7);g.add(ln);}   /* lapisan kain di sisi dalam atap */
      for(let i=0;i<13;i++){box(g,1.9,0.8,0.15,i%2?sage:mat('#f7b8c9'),-12+i*2,5.6,9.05);}
      box(g,26,0.4,0.2,gold,0,6.1,9.1);
      /* lampu gantung di bawah atap tenda (tinggi atap piramida: 12.2 di puncak turun ke 6.0 di tepi) */
      {const roofY=(x,z)=>12.2-6.2*Math.max(Math.abs(x)/13.08,Math.abs(z)/9.42);
       [[-7,-1],[0,-1],[7,-1],[-7,5],[0,5],[7,5],[0,-6]].forEach(q=>{chandelier(g,q[0],4.9,q[1],roofY(q[0],q[1])-0.1);W.glow(S,q[0],g.position.y+4.95,-27+q[1],0xffd98a,3.4,{base:0.8,flick:4});});}
      /* dinding belakang dan samping kain */
      box(g,26,6,0.2,cl,0,3,-9);box(g,0.2,6,18,cl,-13,3,0);box(g,0.2,6,18,cl,13,3,0);
      W.addOBB(S,0,-36,13,0.3,0,true);W.addOBB(S,-13,-27,0.3,9,0,true);W.addOBB(S,13,-27,0.3,9,0,true);
      /* pintu masuk tenda */
      const fl=[];for(let i=0;i<30;i++){fl.push({x:-4+((i%6)*1.6),y:5.0+Math.floor(i/6)*0.2,z:9.2,c:i});}
      const pal=['#f7b8c9','#fbf6ec','#f08aa6','#9fc8a2','#fff2c4'];
      W.inst({g},new THREE.IcosahedronGeometry(0.28,0),mat(0xffffff),fl,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);im.setColorAt(i,c.set(pal[p.c%pal.length]));});
      const sn=new THREE.Mesh(new THREE.PlaneGeometry(7,1.6),new THREE.MeshBasicMaterial({map:signTex(700,160,CFG.pria.panggilan+' & '+CFG.wanita.panggilan,"Walimatul 'Urs"),side:THREE.DoubleSide}));sn.position.set(0,8.2,9.6);g.add(sn);
      for(let i=0;i<5;i++)W.glow(S,-8+i*4,S.H(0,-27)+4.8,-17.6,0xffd98a,2.4,{base:0.8,flick:6});}
    /* ---------- gapura bunga di tengah karpet ---------- */
    flowerArch(S,0,4,0,6.6,4.2);
    {const sn=new THREE.Mesh(new THREE.PlaneGeometry(4.4,0.9),new THREE.MeshBasicMaterial({map:signTex(440,90,'Selamat Datang'),side:THREE.DoubleSide}));sn.position.set(0,S.H(0,4)+5.6,4);S.g.add(sn);}
    /* ---------- lampu jalan, bunting, pot bunga ---------- */
    for(let z=34;z>=-16;z-=10){lamp(S,-3.7,z);lamp(S,3.7,z+1);}
    for(let z=33;z>=-15;z-=10){rosebush(S,-2.4,z,0.9,'#f08aa6');rosebush(S,2.4,z,0.9,'#fbf6ec');}
    [[-3.7,30,3.7,30],[-3.7,12,3.7,12]].forEach(l=>{const y1=post(S,l[0]+0.7,l[1]+1.5,4.2,'#f4efe4'),y2=post(S,l[2]-0.7,l[3]+1.5,4.2,'#f4efe4');bunting(S,{x:l[0]+0.7,y:y1,z:l[1]+1.5},{x:l[2]-0.7,y:y2,z:l[3]+1.5},12,0.8);});
    /* balon */
    {const bl=[];const bc=['#f7b8c9','#fbf6ec','#8fb894','#e8cd82','#c9d9f2'];for(let i=0;i<18;i++){bl.push({x:rnd(-3.2,3.2),y:rnd(5.4,7.8),z:4+rnd(-1,1),c:i,ph:rng()*6});}
      const im=W.inst(S,new THREE.SphereGeometry(0.42,8,6),mat(0xffffff),bl,(p,d,im2,i,c)=>{d.position.set(p.x,S.H(0,4)+p.y,p.z);d.scale.y=1.2;im2.setColorAt(i,c.set(bc[p.c%bc.length]));});
      S.ups.push((dt,S0)=>{const m=new THREE.Matrix4(),d=new THREE.Object3D();bl.forEach((p,i)=>{d.position.set(p.x+Math.sin(S0.t*0.8+p.ph)*0.15,S.H(0,4)+p.y+Math.sin(S0.t*1.1+p.ph)*0.25,p.z);d.scale.set(1,1.2,1);d.updateMatrix();im.setMatrixAt(i,d.matrix);});im.instanceMatrix.needsUpdate=true;});}
    /* ---------- meja buku tamu ---------- */
    {const g=cloth(S,-13.5,4,3.6,1.4,1.0,'#fbf6ec','#8fb894');W.addOBB(S,-13.5,4,1.9,0.8,0,true,1.08);
      const bk=box(g,0.9,0.1,0.65,mat('#6a3d52'),-0.3,1.12,0.05);box(g,0.8,0.05,0.55,mat('#fbf6ec'),-0.3,1.18,0.05);box(g,0.05,0.5,0.05,mat('#c9a24b'),0.9,1.3,0.1);
      hangBoard(g,{w:2.6,h:0.7,y:2.3,z:0.5,tex:signTex(260,70,'Buku Tamu'),postM:mat('#7a5233'),bottom:0.95,top:2.85});}
    /* ---------- hidangan ---------- */
    {[[14,0],[18.5,3],[14,6]].forEach((p,i)=>{umbrellaTable(S,p[0],p[1],['#fbf6ec','#f7e2e6','#e3eedd'][i]);dishes(S,p[0],p[1],2.0,6);});
      const hg=new THREE.Group();hg.position.set(16,S.H(16,-1.5),-1.5);S.g.add(hg);
      hangBoard(hg,{S,w:2.6,h:0.7,y:2.9,tex:signTex(260,70,'Hidangan'),postM:mat('#7a5233'),bottom:-0.1,top:3.4});}
    /* ---------- meja dan kursi tamu ---------- */
    [[-21,-6],[-24,-14],[-17,-16],[22,-14],[26,-6]].forEach(p=>{
      const g=new THREE.Group();g.position.set(p[0],S.H(p[0],p[1]),p[1]);S.g.add(g);
      const t=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,0.12,12),mat('#fbf6ec'));t.position.y=1.0;g.add(t);
      const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,1.0,6),mat('#8a6a4a'));lg.position.y=0.5;g.add(lg);
      const cl=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.5,0.5,12,1,true),mat('#fbf6ec',{side:THREE.DoubleSide}));cl.position.y=0.8;g.add(cl);
      const fl=new THREE.Mesh(new THREE.IcosahedronGeometry(0.22,0),mat('#f08aa6'));fl.position.y=1.3;g.add(fl);
      for(let i=0;i<5;i++){const a=i*1.256+0.3;const ch=new THREE.Group();ch.position.set(Math.cos(a)*2.0,0,Math.sin(a)*2.0);ch.rotation.y=-a-Math.PI/2;g.add(ch);chairMesh(ch);
        addSeat(S,Math.round(p[0])+'_'+Math.round(p[1])+'_'+i,p[0]+Math.cos(a)*2.0,p[1]+Math.sin(a)*2.0,-Math.cos(a),-Math.sin(a));}
      W.addCircle(S,p[0],p[1],1.5,1.06);   /* meja bundar: bisa dipijak */
    });
    /* ---------- kandang kambing ---------- */
    {const cx=-29,cz=18;fence(S,cx-6,cz-5,cx+6,cz-5,{color:'#a2714a',h:1.0});fence(S,cx-6,cz+5,cx+6,cz+5,{color:'#a2714a',h:1.0});fence(S,cx-6,cz-5,cx-6,cz+5,{color:'#a2714a',h:1.0});fence(S,cx+6,cz-5,cx+6,cz+5,{color:'#a2714a',h:1.0});
      for(let i=0;i<4;i++){const h=new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.8,0.7,8),mat('#e2c26a'));h.position.set(cx-4+i*0.2,S.H(cx,cz)+0.35,cz-3.5+i*0.3);S.g.add(h);W.addCircle(S,cx-4+i*0.2,cz-3.5+i*0.3,0.8,0.7);}
      for(let i=0;i<2;i++)W.addMob(S,{kind:'goat',variant:i,x:cx+rnd(-3,3),z:cz+rnd(-2,2),hx:cx,hz:cz,r:3.6,pettable:true,shadow:0.7});}
    /* ---------- photobooth ---------- */
    {const g=new THREE.Group();g.position.set(26,S.H(26,14),14);g.rotation.y=-0.5;S.g.add(g);
      const bd=new THREE.Mesh(new THREE.PlaneGeometry(5.2,3.4),new THREE.MeshBasicMaterial({map:signTex(520,340,'Foto Bersama','Abadikan hadirmu',{c1:'#f7e2e6',c2:'#f1d3da'}),side:THREE.DoubleSide}));bd.position.y=2.6;g.add(bd);
      box(g,0.18,4.4,0.18,mat('#c9a24b'),-2.7,2.2,0);box(g,0.18,4.4,0.18,mat('#c9a24b'),2.7,2.2,0);
      for(let i=0;i<10;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.28,0),mat(['#f08aa6','#fbf6ec','#9fc8a2'][i%3]));f.position.set(-2.4+i*0.53,0.35+((i*7)%3)*0.1,0.5);g.add(f);}
      W.addOBB(S,26,14,2.7,0.4,-0.5,true);}
    /* ---------- NPC ---------- */
    S.rani=W.addNPC(S,{id:21,key:'rani',name:'Mbak Rani',role:'Penerima Tamu',look:'rani',x:-16.6,z:4.8,fx:0.9,fz:0.3,pitch:620,wave:true,talk:n=>W.story.talk.rani(n)});
    S.amb=[{name:'murmur',x:2,z:6,R:30,every:[3,6]},{name:'clink',x:16.2,z:-2.2,R:18,every:[5,10]},{name:'shutter',x:24.6,z:12.4,R:22,every:[8,16]},{name:'pages',x:-13.5,z:6,R:12,every:[8,14]}];   /* resepsi, konsumsi, spot foto, buku tamu */
    S.siti=W.addNPC(S,{id:22,key:'siti',name:'Bu Siti',role:'Seksi Konsumsi',look:'siti',x:16.2,z:-2.2,fx:0,fz:1,pitch:560,talk:n=>W.story.talk.siti(n)});
    S.umar=W.addNPC(S,{id:23,key:'umar',name:'Pak Haji Umar',role:'Tamu Kehormatan',look:'umar',x:-18.5,z:-9,fx:0.7,fz:0.7,still:true,pitch:350,talk:n=>W.story.talk.umar(n)});
    S.tamu1=W.addNPC(S,{id:24,key:'dodi',name:'Pak Dodi',role:'Tamu',look:'tamu1',x:-20,z:-10.6,fx:0.8,fz:-0.2,still:true,pitch:440,talk:n=>W.story.talk.dodi(n)});
    S.dimas=W.addNPC(S,{id:25,key:'dimas',name:'Mas Dimas',role:'Panitia',look:'foto',x:3.8,z:-21,fx:-0.2,fz:1,pitch:480,talk:n=>W.story.talk.dimas(n)});
    S.tamu2=W.addNPC(S,{id:26,key:'lia',name:'Bu Lia',role:'Tamu',look:'tamu3',x:23,z:11.5,fx:0.2,fz:1,pitch:610,wander:2,talk:n=>W.story.talk.lia(n)});
    S.anak=W.addNPC(S,{id:27,key:'salsa',name:'Salsa',role:'Anak Tamu',look:'anak2',x:21,z:-10,fx:1,fz:0,wander:6,scale:0.78,pitch:800,talk:n=>W.story.talk.salsa(n)});
    S.anak1=W.addNPC(S,{id:28,key:'fikri',name:'Fikri',role:'Anak Tamu',look:'anak1',x:19,z:-12,fx:-1,fz:0,wander:6,scale:0.8,pitch:740,talk:n=>W.story.talk.fikri(n)});
    for(let i=0;i<Math.round(3*K());i++)W.addMob(S,{kind:'bird',variant:i,x:rnd(-20,20),z:rnd(-10,20),hx:rnd(-15,15),hz:rnd(-5,25),r:rnd(8,14)});
    for(let i=0;i<Math.round(6*K());i++){const hx=rnd(-35,35),hz=rnd(-10,38);W.addMob(S,{kind:'butterfly',x:hx,z:hz,hx,hz,r:7,tint:pick(['#ffd1e0','#ffe9a8','#cfe6ff','#e6d2ff','#ffffff'])});}
    for(let i=0;i<3;i++)W.addMob(S,{kind:'rabbit',variant:i,x:-30+rnd(-3,3),z:-4+rnd(-3,3),hx:-30,hz:-4,r:6,pettable:true});
    /* ---------- interaksi ---------- */
    S.interacts.push({x:-13.5,z:6.0,r:1.7,label:'Tulis di Buku Tamu',act:()=>W.story.act.guestbook()});
    S.interacts.push({x:24.6,z:12.4,r:2.6,label:'Berfoto bersama',act:()=>W.story.act.photo()});
    S.interacts.push({x:3.4,z:30,r:2.4,label:'Baca papan informasi',enabled:()=>true,act:()=>W.openCard()});
    {const g=new THREE.Group();g.position.set(3.4,S.H(3.4,31),31);g.rotation.y=-0.2;S.g.add(g);
      hangBoard(g,{S,w:2.4,h:1.5,y:2.3,tex:signTex(240,150,'Informasi Acara',W.EV.fmtJam(W.EV.main).split(' ')[0]+' '+CFG.zona.label),postM:mat('#7a5233'),bottom:-0.1,top:3.3});}
    S.exits.push({x:0,z:-25.5,r:3.2,enabled:()=>W.story.state.metRani,locked:()=>!W.story.state.metRani,go:()=>W.story.exit('yard')});
    S.exits.push({x:0,z:-25.5,r:3.2,enabled:()=>!W.story.state.metRani,go:()=>W.story.denyExit('yard'),show:false,arrow:false});
    S.exits.push({x:0,z:41.2,r:3.2,show:false,back:true,go:()=>W.story.exit('yardBack')});
    S.mini={x0:-42,x1:42,z0:-30,z1:42,bg:'#78bf66',shapes:[{t:'r',x:0,z:8,w:4,h:64,col:'#b04a58'},{t:'r',x:0,z:-27,w:26,h:18,col:'#f1ead8'},{t:'r',x:-13.5,z:4,w:3.6,h:1.4,col:'#8fb894'},{t:'r',x:16,z:3,w:6,h:8,col:'#f1d6a0'},{t:'r',x:-29,z:18,w:12,h:10,col:'#d8c27a'}]};
  }
};

/* =======================================================================
   BAB 4 — PELAMINAN
   ======================================================================= */
W.scenes.hall={
  chapterTitle:'Pelaminan',card:['','Pelaminan',"Walimatul 'Urs {pria} & {wanita}"],hourBefore:0.3,
  spawn:{x:0,z:10,yaw:0},camDist:12,camPitch:0.5,menuOrbit:26,menuHeight:12,menuCenter:{x:0,z:0},
  build(S){
    const rng=mulberry32(51);
    const SH=0.35;
    S.H=(x,z)=>{if(Math.abs(x)<8.6&&z<-6.2&&z>-14)return SH;if(Math.abs(x)<9.6&&z<-5.2&&z>-14)return SH*0.5;return 0;};
    S.bounds={x0:-14.2,x1:14.2,z0:-12.6,z1:17.5};S.fog={near:34,far:130};S.camClamp={x0:-14.5,x1:14.5,z0:-12.5,z1:18.8,ymax:6.6};S.lightMul=0.8;S.hemiGround=new THREE.Color('#e6d6b4');
    S.floorKind=()=>'carpet';
    S.petals=['#fbd5df','#ffffff','#f7b8c9'];
    /* lantai & karpet */
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(32,34).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:0xe2d4b2,flatShading:true,shininess:0}));fl.position.set(0,0,2);S.g.add(fl);
    const cp=new THREE.Mesh(new THREE.PlaneGeometry(3.6,24).rotateX(-Math.PI/2),decalMat(0xb04a58,1));cp.position.set(0,0.04,3);S.g.add(cp);
    [-1.6,1.6].forEach(x=>{const e=new THREE.Mesh(new THREE.PlaneGeometry(0.26,24).rotateX(-Math.PI/2),decalMat(0xe8cd82,2));e.position.set(x,0.06,3);S.g.add(e);});
    /* panggung */
    {const g=new THREE.Group();S.g.add(g);
      box(g,17.2,SH*0.5,8.8,mat('#e9dfc8'),0,SH*0.25,-9.6);box(g,16,SH*0.5,7.6,mat('#fbf6ec'),0,SH*0.75,-9.6);
      const sc=new THREE.Mesh(new THREE.PlaneGeometry(14,0.01).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xb04a58}));
      const mid=new THREE.Mesh(new THREE.PlaneGeometry(6,6.8).rotateX(-Math.PI/2),decalMat(0xefd9dd,1));mid.position.set(0,SH+0.04,-9.6);g.add(mid);
      /* latar pelaminan */
      const bd=new THREE.Mesh(new THREE.PlaneGeometry(16.4,8.4),new THREE.MeshBasicMaterial({map:canvasTex(820,420,(x,w,h)=>{
        const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#fbf6ec');gr.addColorStop(1,'#f1e0d2');x.fillStyle=gr;x.fillRect(0,0,w,h);
        x.strokeStyle='#c9a24b';x.lineWidth=7;x.beginPath();x.ellipse(w/2,h*0.62,w*0.34,h*0.44,0,Math.PI,0);x.lineTo(w*0.84,h);x.lineTo(w*0.16,h);x.closePath();x.stroke();
        x.fillStyle='rgba(143,184,148,.18)';x.fillRect(0,0,w,h);
        x.textAlign='center';x.textBaseline='middle';x.fillStyle='#3b2c48';
        textFit(x,CFG.pria.panggilan,w/2,h*0.28,w*0.5,'italic 700 {s}px "Playfair Display",Georgia,serif',h*0.2);
        x.fillStyle='#c9a24b';x.font='italic 600 '+(h*0.14)+'px "Playfair Display",Georgia,serif';x.fillText('&',w/2,h*0.46);
        x.fillStyle='#3b2c48';textFit(x,CFG.wanita.panggilan,w/2,h*0.64,w*0.5,'italic 700 {s}px "Playfair Display",Georgia,serif',h*0.2);
        x.fillStyle='#8a6b22';x.font='600 '+(h*0.055)+'px Poppins,sans-serif';x.fillText(W.EV.fmtTgl(W.EV.main).toUpperCase(),w/2,h*0.8);
      })}));bd.position.set(0,SH+4.2,-13.45);g.add(bd);
      /* bunga di tepi latar */
      const bl=[];const pal=['#f7b8c9','#fbf6ec','#f08aa6','#9fc8a2','#fff2c4','#fbd5df'];
      for(let i=0;i<70;i++){const a=Math.PI*(i/69);bl.push({x:Math.cos(a)*7.4*(i%2?1:1.03),y:SH+3.2+Math.sin(a)*4.6+((i*13)%7)*0.04,z:-13.2+((i*5)%3)*0.12,c:i});}
      for(let i=0;i<40;i++){bl.push({x:-8+i*0.4,y:SH+0.35+((i*11)%5)*0.12,z:-12.8+((i*7)%4)*0.18,c:i+3});}
      W.inst({g},new THREE.IcosahedronGeometry(0.36,0),mat(0xffffff),bl,(p,d,im,i,c)=>{d.position.set(p.x,p.y,p.z);d.scale.setScalar(0.7+((p.c*31)%6)/10);im.setColorAt(i,c.set(pal[p.c%pal.length]));});
      /* kursi pelaminan */
      [-2.3,2.3].forEach(x=>{box(g,2.2,0.7,1.4,mat('#b04a58'),x,SH+0.45,-10.6);box(g,2.2,2.2,0.3,mat('#b04a58'),x,SH+1.5,-11.3);box(g,2.4,0.15,1.6,mat('#d9b95a'),x,SH+0.82,-10.6);
        const top=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.1,6,12,Math.PI),mat('#d9b95a'));top.position.set(x,SH+2.6,-11.3);g.add(top);});
      W.addOBB(S,-2.3,-10.6,1.1,0.7,0,true,0.9);W.addOBB(S,2.3,-10.6,1.1,0.7,0,true,0.9);   /* kursi pelaminan: bisa dipijak */
      /* tiang bunga di depan panggung */
      [-7.6,7.6].forEach(x=>{box(g,0.5,5,0.5,mat('#d9b95a'),x,2.5+SH,-5.6);const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.8,0),mat('#f7b8c9'));f.position.set(x,5.2+SH,-5.6);g.add(f);W.addCircle(S,x,-5.6,0.5);});
    }
    /* dinding kain */
    {const dr=canvasTex(256,64,(x,w,h)=>{x.fillStyle='#fbf6ec';x.fillRect(0,0,w,h);for(let i=0;i<16;i++){x.fillStyle=i%2?'rgba(201,162,75,.16)':'rgba(255,255,255,.4)';x.fillRect(i*16,0,16,h);}x.fillStyle='rgba(143,184,148,.28)';x.fillRect(0,0,w,6);});
      dr.wrapS=dr.wrapT=THREE.RepeatWrapping;dr.repeat.set(5,1);
      const dm=new THREE.MeshBasicMaterial({map:dr,side:THREE.DoubleSide,fog:true});
      const wallH=9;
      [[-15,2,0,34],[15,2,0,34]].forEach(w=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w[3],wallH),dm);m.rotation.y=Math.PI/2;m.position.set(w[0],wallH/2,w[1]);S.g.add(m);});
      const back=new THREE.Mesh(new THREE.PlaneGeometry(30,wallH),dm);back.position.set(0,wallH/2,-14.3);S.g.add(back);
      [[-9.3,19],[9.3,19]].forEach(w=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(11.4,wallH),dm);m.position.set(w[0],wallH/2,w[1]);S.g.add(m);});
      W.addOBB(S,-9.3,17.9,5.7,0.4,0,true);W.addOBB(S,9.3,17.9,5.7,0.4,0,true);
      const top=new THREE.Mesh(new THREE.BoxGeometry(31,0.5,0.4),mat('#d9b95a'));top.position.set(0,wallH,-14.3);S.g.add(top);
    }
    /* langit-langit tenda: kain miring ke bubungan (pelana), bubungan emas, segitiga di kedua ujung, lampu gantung */
    const CY0=9,CY1=11.6,CZ0=-14.3,CZ1=19;
    {const cm=ceilingCloth(),gd=mat('#d9b95a');
      ceilingQuad(S.g,-15,CY0,0,CY1,CZ0,CZ1,cm);ceilingQuad(S.g,15,CY0,0,CY1,CZ0,CZ1,cm);
      [CZ0+0.05,CZ1-0.05].forEach(zz=>{const sh=new THREE.Shape();sh.moveTo(-15,CY0);sh.lineTo(15,CY0);sh.lineTo(0,CY1);const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:0xf6ecd8,side:THREE.DoubleSide,fog:true}));m.position.z=zz;S.g.add(m);});
      box(S.g,0.3,0.26,CZ1-CZ0,gd,0,CY1,(CZ0+CZ1)/2);[-15,15].forEach(x=>box(S.g,0.34,0.3,CZ1-CZ0,gd,x,CY0,(CZ0+CZ1)/2));
      const ceilY=x=>CY0+(CY1-CY0)*(1-Math.abs(x)/15);
      /* tiga baris lampu gantung sepanjang tenda: tengah (besar) dan dua sisi */
      [[0,-6],[0,3],[0,12],[-7,-2],[7,-2],[-7,9],[7,9]].forEach(p=>{chandelier(S.g,p[0],7.4,p[1],ceilY(p[0]));W.glow(S,p[0],7.45,p[1],0xffd98a,4.2,{base:0.8,flick:4});});
      /* untaian lampu kecil melengkung di sepanjang bubungan */
      const bl=[];[-4,4].forEach((x,k)=>{for(let i=0;i<24;i++){const t=i/23;bl.push({x:x*(1+0.25*Math.sin(t*Math.PI*3)),y:ceilY(x)-0.55-Math.abs(Math.sin(t*Math.PI*3))*0.35,z:-13.5+t*32});}});
      W.inst({g:S.g},new THREE.SphereGeometry(0.11,6,5),new THREE.MeshBasicMaterial({color:0xfff0c4}),bl,(q,d)=>{d.position.set(q.x,q.y,q.z);});}
    {for(let i=0;i<12;i++)W.glow(S,-13+i*2.4,8.2,-13.6,0xffd98a,1.6,{base:0.7,flick:5});
      [[-14.5,-9,14.5,-9],[-14.5,6,14.5,6]].forEach(l=>bunting(S,{x:l[0],y:8.8,z:l[1]},{x:l[2],y:8.8,z:l[3]},22,1.0,['#fbf6ec','#f7b8c9','#8fb894','#e8cd82']));}
    /* meja tamu */
    [[-9.6,-1],[-9.6,6.5],[9.6,-1],[9.6,6.5],[-9.6,12],[9.6,12]].forEach(p=>{
      const g=new THREE.Group();g.position.set(p[0],0,p[1]);S.g.add(g);
      const t=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,0.12,12),mat('#fbf6ec'));t.position.y=1.0;g.add(t);
      const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,1.0,6),mat('#8a6a4a'));lg.position.y=0.5;g.add(lg);
      const cl=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.5,0.5,12,1,true),mat('#fbf6ec',{side:THREE.DoubleSide}));cl.position.y=0.8;g.add(cl);
      const vs=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.18,0.5,6),mat('#d9b95a'));vs.position.y=1.3;g.add(vs);
      for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry(0.16,0),mat(['#f7b8c9','#fbf6ec','#f08aa6'][i%3]));f.position.set(Math.cos(i*1.26)*0.2,1.65,Math.sin(i*1.26)*0.2);g.add(f);}
      for(let i=0;i<5;i++){const a=i*1.256+0.3;const ch=new THREE.Group();ch.position.set(Math.cos(a)*2.0,0,Math.sin(a)*2.0);ch.rotation.y=-a-Math.PI/2;g.add(ch);chairMesh(ch);
        addSeat(S,Math.round(p[0])+'_'+Math.round(p[1])+'_'+i,p[0]+Math.cos(a)*2.0,p[1]+Math.sin(a)*2.0,-Math.cos(a),-Math.sin(a));}
      W.glow(S,p[0],1.7,p[1],0xffc98a,2.4,{base:0.9,flick:6});
      W.addCircle(S,p[0],p[1],1.5,1.06);   /* meja bundar: bisa dipijak */
    });
    /* tiang lampu pintu */
    [[-3.2,16.5],[3.2,16.5]].forEach(p=>{lamp(S,p[0],p[1]);});
    /* kelopak jatuh dari atas */
    S.ups.push((dt)=>{if(Math.random()<dt*4)W.emit(2,rnd(-10,10),9,rnd(-10,14),rnd(-.3,.3),-rnd(.5,.9),rnd(-.3,.3),rnd(8,11),0.34,pick(['#fbd5df','#ffffff','#f7b8c9']),{sw:0.8,a:0.9});});
    S.petals=null;

    /* ---------- NPC ---------- */
    const Y=SH;
    S.groom=W.addNPC(S,{id:31,key:'groom',name:CFG.pria.panggilan,role:'Mempelai Pria',look:'groom',x:-2.3,z:-8.2,fx:0.05,fz:1,still:true,pitch:400,talk:n=>W.story.talk.groom(n)});S.groom.y=Y;
    S.amb=[{name:'murmur',x:0,z:2,R:30,every:[2.5,5]},{name:'shutter',x:5.6,z:-1.6,R:28,every:[7,14]}];   /* gumaman tamu & fotografer di aula */
    S.bride=W.addNPC(S,{id:32,key:'bride',name:CFG.wanita.panggilan,role:'Mempelai Wanita',look:'bride',x:2.3,z:-8.2,fx:-0.05,fz:1,still:true,pitch:680,talk:n=>W.story.talk.bride(n)});S.bride.y=Y;
    S.bapakP=W.addNPC(S,{id:33,key:'bapakP',name:W.parentLabel('pria','ayah'),role:'Ayah Mempelai Pria',look:'bapakP',x:-5.7,z:-8.6,fx:0.4,fz:1,still:true,pitch:360,talk:n=>W.story.talk.ortu(n,'pria','ayah')});S.bapakP.y=Y;
    S.ibuP=W.addNPC(S,{id:34,key:'ibuP',name:W.parentLabel('pria','ibu'),role:'Ibu Mempelai Pria',look:'ibuP',x:-4.5,z:-7.2,fx:0.4,fz:1,still:true,pitch:600,talk:n=>W.story.talk.ortu(n,'pria','ibu')});S.ibuP.y=Y;
    S.bapakW=W.addNPC(S,{id:35,key:'bapakW',name:W.parentLabel('wanita','ayah'),role:'Ayah Mempelai Wanita',look:'bapakW',x:5.7,z:-8.6,fx:-0.4,fz:1,still:true,pitch:370,talk:n=>W.story.talk.ortu(n,'wanita','ayah')});S.bapakW.y=Y;
    S.ibuW=W.addNPC(S,{id:36,key:'ibuW',name:W.parentLabel('wanita','ibu'),role:'Ibu Mempelai Wanita',look:'ibuW',x:4.5,z:-7.2,fx:-0.4,fz:1,still:true,pitch:620,talk:n=>W.story.talk.ortu(n,'wanita','ibu')});S.ibuW.y=Y;
    S.mc=W.addNPC(S,{id:37,key:'mc',name:'Pak Anton',role:'Pembawa Acara',look:'anton',x:-6.4,z:-3.6,fx:0.7,fz:0.7,still:true,pitch:420,talk:n=>W.story.talk.mc(n)});
    S.foto=W.addNPC(S,{id:38,key:'foto',name:'Mas Rama',role:'Fotografer',look:'foto',x:5.6,z:-1.6,fx:-0.5,fz:-0.8,still:true,pitch:500,talk:n=>W.story.talk.foto(n)});
    S.g1=W.addNPC(S,{id:39,key:'g1',name:'Pak Dodi',role:'Tamu',look:'tamu1',x:-9.6,z:3.3,fx:0.3,fz:-0.9,still:true,wave:false,pitch:440,talk:n=>W.story.talk.hallGuest(n,0)});
    S.g2=W.addNPC(S,{id:40,key:'g2',name:'Bu Wati',role:'Tamu',look:'tamu2',x:9.6,z:4.1,fx:-0.2,fz:0.9,still:true,pitch:600,talk:n=>W.story.talk.hallGuest(n,1)});
    S.g3=W.addNPC(S,{id:41,key:'g3',name:'Bu Lia',role:'Tamu',look:'tamu3',x:-5.8,z:7.0,fx:0.8,fz:-0.3,still:true,pitch:610,talk:n=>W.story.talk.hallGuest(n,2)});
    /* kupu-kupu & burung tidak ada di dalam tenda; hanya kelopak dan cahaya */
    S.exits.push({x:0,z:17.2,r:2.6,show:false,back:true,go:()=>W.story.exit('hallBack')});
    S.mini={x0:-15,x1:15,z0:-14,z1:18,bg:'#e9dfc8',shapes:[{t:'r',x:0,z:-9.6,w:16,h:7.6,col:'#fbf6ec'},{t:'r',x:0,z:3,w:3.6,h:24,col:'#b04a58'},{t:'c',x:-9.6,z:-1,r:1.5,col:'#f1d6a0'},{t:'c',x:9.6,z:-1,r:1.5,col:'#f1d6a0'},{t:'c',x:-9.6,z:6.5,r:1.5,col:'#f1d6a0'},{t:'c',x:9.6,z:6.5,r:1.5,col:'#f1d6a0'}]};
  }
};
/* =======================================================================
   TEMPAT BONUS — AIR TERJUN (kolam dalam untuk berenang)
   Di luar jalur bab; dicapai dari jalan setapak di sudut timur laut Taman Kelinci.
   Air dalam (> 0.85) membuat pemain berenang (lihat core.js: S.waterAt). Lompat dari batu di sisi barat untuk terjun.
   ======================================================================= */
W.scenes.falls={
  chapterTitle:'Air Terjun',card:['','Air Terjun','Kolam jernih untuk berenang'],hourAt:13,
  spawn:{x:0,z:42,yaw:0},camDist:13,camPitch:0.3,menuOrbit:34,menuHeight:14,
  build(S){
    const rng=mulberry32(77);
    const PO={x:0,z:-31,R:15},FZ=-44.5;                 /* kolam; kaki tebing */
    const way=[[0,46],[4,30],[-4,14],[1,-8],[0,-14]];   /* jalan setapak dari gerbang selatan ke tepi kolam */
    const ledge=(x,z)=>3.0*sstep(-31,-21,x)*(1-sstep(-17,-15,x))*(1-sstep(2.6,4.6,Math.abs(z-PO.z)));   /* batu loncat di sisi barat kolam */
    const poolDepth=(x,z)=>3.6*(1-sstep(PO.R-7.5,PO.R+0.8,Math.hypot(x-PO.x,z-PO.z)));
    S.H=(x,z)=>{
      const cm=sstep(FZ,FZ-5.5,z);                                         /* tebing di utara */
      const pd=pathDist(way,x,z);
      let h=0.45+(fbm(x*0.05+11,z*0.05+11)-0.5)*1.8*sstep(3,12,pd)*(1-cm);
      h-=poolDepth(x,z);
      const lh=ledge(x,z);if(lh>0.01)h=Math.max(h,0.45+lh);
      h+=cm*(24+(fbm(x*0.12+5,z*0.12+5)-0.5)*5)-cm*1.5*(1-sstep(2.6,4.8,Math.abs(x)));   /* tebing + alur air terjun */
      return h+edgeRise(x,z,0,-8,48,26,16);
    };
    S.waterY=0;S.waterAt=(x,z)=>S.H(x,z)<-0.05&&z>FZ-1.5?0:null;S.inWater=(x,z)=>S.waterAt(x,z)!=null;
    S.floorKind=(x,z)=>S.waterAt(x,z)!=null?'water':(Math.abs(x+19)<3&&Math.abs(z-PO.z)<3.4?'rock':'grass');
    S.bounds={x0:-46,x1:46,z0:-43.4,z1:48};S.fog={near:60,far:200};   /* z0: berhenti tepat di depan tirai air terjun (tidak bisa masuk ke dalam tirai / memanjat kaki tebing) */
    S.amb=[{name:'fall',x:0,z:FZ,R:60,every:[0.8,1.0]},{name:'lap',x:0,z:PO.z,R:30,every:[1.8,3.4]},{name:'creak',x:-30,z:30,R:20,every:[5,10]}];
    S.petals=['#ffffff','#fff2c4','#fbd5df'];
    const cSand=new THREE.Color('#e3d3a2'),cBed=new THREE.Color('#3f7f93'),cRock=new THREE.Color('#8a867f'),cRock2=new THREE.Color('#6f7c70');
    W.terrain(S,{size:140,seg:112,color:(x,z,h,c)=>{
      grassCol(c,x,z,h);
      const pd=pathDist(way,x,z);c.lerp(cPath,(1-sstep(1.6,2.8,pd))*0.85);
      const d=Math.hypot(x-PO.x,z-PO.z);
      if(d<PO.R+3.5)c.lerp(cSand,sstep(PO.R+3.2,PO.R-0.5,d)*0.85);
      if(d<PO.R-1)c.lerp(cBed,sstep(PO.R-1,PO.R-6,d));
      const rk=Math.max(sstep(FZ+1.5,FZ-3,z),sstep(5,10,h)*0.9,ledge(x,z)>0.2?0.9:0);
      if(rk>0)c.lerp(cRock,rk).lerp(cRock2,(fbm(x*0.2,z*0.2)-0.3)*rk);
    }});
    /* ---------- tumbuhan & batu ---------- */
    S.treeCx=0;S.treeCz=-8;S.treeR=44;S.treeR0=6;
    const clear=(x,z)=>pathDist(way,x,z)>4.5&&Math.hypot(x-PO.x,z-PO.z)>PO.R+3&&z>FZ+2&&Math.abs(x)<48&&!(x<-14&&x>-33&&Math.abs(z-PO.z)<7);
    addTrees(S,makeTrees(S,rng,Math.round(72*K()),clear,0.22));
    S.flowCx=0;S.flowCz=0;S.flowW=92;S.flowD=92;
    addFlowers(S,makeFlowers(S,rng,Math.round(260*K()),(x,z)=>pathDist(way,x,z)>2.5&&Math.hypot(x-PO.x,z-PO.z)>PO.R+1.2&&z>FZ+3&&!(x<-14&&x>-33&&Math.abs(z-PO.z)<7)));
    addRocks(S,scatter(rng,Math.round(26*K()),()=>{const a=rng()*6.283,r=PO.R-1+rng()*6,x=PO.x+Math.cos(a)*r,z=PO.z+Math.sin(a)*r;if(z<FZ+3||(x<-14&&x>-33&&Math.abs(z-PO.z)<7)||pathDist(way,x,z)<3)return null;return{x,z,h:S.H(x,z),s:0.55+rng()*1.3,ry:rng()*6};}));
    /* ---------- kolam ---------- */
    water(S,PO.x,PO.z,PO.R+1.0,0,0x3fb7cc);
    {const lp=[],lo=[],rd=[];
      for(let i=0;i<14;i++){const a=rng()*6.28,r=3+rng()*(PO.R-8),x=PO.x+Math.cos(a)*r,z=PO.z+Math.sin(a)*r;if(z<FZ+6)continue;lp.push({x,z,s:0.6+rng()*0.5});if(i%3===0)lo.push({x,z});}
      W.inst(S,new THREE.CircleGeometry(0.8,8).rotateX(-Math.PI/2),mat('#4fa05a'),lp,(p,d)=>{d.position.set(p.x,0.04,p.z);d.scale.setScalar(p.s);});
      W.inst(S,new THREE.IcosahedronGeometry(0.2,0),mat('#ffd1e0'),lo,(p,d)=>{d.position.set(p.x+0.15,0.14,p.z+0.1);});
      for(let i=0;i<40;i++){const a=rng()*6.28,r=PO.R-0.6+rng()*2.2,x=PO.x+Math.cos(a)*r,z=PO.z+Math.sin(a)*r;if(z<FZ+3||(x<-14&&x>-20&&Math.abs(z-PO.z)<4))continue;rd.push({x,z,s:0.8+rng()*0.9});}
      W.inst(S,new THREE.ConeGeometry(0.08,1.5,4).translate(0,0.75,0),mat('#5a9a3f'),rd,(p,d)=>{d.position.set(p.x,Math.max(S.H(p.x,p.z),-0.2),p.z);d.scale.setScalar(p.s);});}
    for(let i=0;i<3;i++)W.addMob(S,{kind:'duck',variant:i%2,x:PO.x+4,z:PO.z+6,cx:PO.x,cz:PO.z+4,hx:PO.x,hz:PO.z+4,r:3+i*2.4,water:0,shadow:0.4});
    /* ---------- air terjun: lembaran air mengikuti lereng tebing, tekstur mengalir turun ---------- */
    {const rows=18,cols=8,zA=FZ-6,zB=FZ+0.4,pos=[],uv=[],idx=[];
      for(let r=0;r<=rows;r++){const z=zA+(zB-zA)*r/rows;for(let c=0;c<=cols;c++){const x=-3.5+7*c/cols;
          /* digeser 0,55 m menjauhi permukaan tebing SEARAH NORMALNYA (bukan hanya ke atas): di lereng yang hampir tegak, geseran ke atas
             membuat lembaran tertanam di balik tebing sehingga tampak terpotong-potong */
          const gx=(S.H(x+0.15,z)-S.H(x-0.15,z))/0.3,gz=(S.H(x,z+0.15)-S.H(x,z-0.15))/0.3,nl=Math.hypot(gx,1,gz),y0=S.H(x,z);
          pos.push(x-gx/nl*0.55,Math.max(y0+0.55/nl,0.02),z-gz/nl*0.55);uv.push(c/cols,r/rows*3);}}
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=r*(cols+1)+c,b=a+1,d=a+cols+1,e=d+1;idx.push(a,d,b,b,d,e);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setIndex(idx);g.computeVertexNormals();
      const tx=canvasTex(64,256,(x,w,h)=>{
        const gr=x.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#b9e6f7');gr.addColorStop(0.5,'#f4fcff');gr.addColorStop(1,'#b9e6f7');x.fillStyle=gr;x.fillRect(0,0,w,h);
        for(let i=0;i<46;i++){const px=rnd(0,w),py=rnd(0,h),lw=rnd(1.5,5),ln=rnd(30,120);x.fillStyle=i%3?'rgba(255,255,255,.85)':'rgba(120,190,225,.55)';x.fillRect(px,py,lw,ln);if(py+ln>h)x.fillRect(px,py-h,lw,ln);}});
      tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
      const fm=new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8});
      const fall=new THREE.Mesh(g,fm);fall.userData.dyn=true;fall.renderOrder=4;S.g.add(fall);
      S.ups.push(dt=>{tx.offset.y-=dt*1.5;});}
    /* buih di dasar + kabut percik + pelangi tipis */
    {const foam=new THREE.Mesh(new THREE.CircleGeometry(4.2,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:W.tex.blob,transparent:true,opacity:0.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));
      foam.position.set(0,0.06,FZ+1.2);foam.scale.set(1.3,1,0.9);foam.userData.dyn=true;foam.renderOrder=5;S.g.add(foam);
      let acc=0;
      S.ups.push((dt,S0)=>{foam.material.opacity=0.55+0.15*Math.sin(S0.t*3);foam.scale.x=1.3+0.08*Math.sin(S0.t*2.1);
        acc+=dt*22;while(acc>1){acc--;W.emit(0,rnd(-3,3),0.4,FZ+rnd(0.2,2.2),rnd(-.5,.5),rnd(0.9,2.1),rnd(0.3,1.1),rnd(1.3,2.3),rnd(1.3,2.4),'#ffffff',{a:0.26,g:-0.35,grow:1.5});}});   /* kabut percik lebih tipis: karakter di depan tirai tidak memutih/kabur */
      const cols=['#ff6b6b','#ffb066','#ffe27a','#8fe08f','#6ec3ff','#a98aff'];
      cols.forEach((c,i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(11.5-i*0.34,0.17,5,44,Math.PI),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.2,depthWrite:false,fog:false}));m.position.set(3,0.4,FZ+1);m.userData.dyn=true;S.g.add(m);});}
    /* ---------- batu loncat (barat kolam): tangga alami landai, tepi curam ke air ---------- */
    {const rk=mat('#8a867f');[[-19,-33.2,1.7,1.1],[-20.5,-28.4,1.3,0.9],[-17.4,-30,1.0,0.8]].forEach(p=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(p[2],0),rk);m.position.set(p[0],S.H(p[0],p[1])+p[3]*0.35,p[1]);m.scale.y=0.7;S.g.add(m);W.addCircle(S,p[0],p[1],p[2]*0.8,p[3]*0.35+0.6*p[2]);});}   /* bisa dipijak: loncat dari batu ke batu */
    /* ---------- papan petunjuk ---------- */
    {const g=new THREE.Group();g.position.set(4.6,S.H(4.6,36),36);g.rotation.y=-0.3;S.g.add(g);
      hangBoard(g,{S,w:2.4,h:0.8,y:2.2,tex:signTex(240,80,'Air Terjun','Silakan berenang'),postM:mat('#7a5233'),bottom:-0.1,top:2.8});}
    {const g=new THREE.Group();g.position.set(-4.6,S.H(-4.6,43),43);g.rotation.y=0.3;S.g.add(g);
      hangBoard(g,{S,w:2.4,h:0.8,y:2.2,tex:signTex(240,80,'Kembali','Taman Kelinci'),postM:mat('#7a5233'),bottom:-0.1,top:2.8});}
    /* riak melingkar di sekitar pemain yang sedang berenang */
    {const rg=new THREE.Mesh(new THREE.RingGeometry(0.75,0.95,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));
      rg.userData.dyn=true;rg.visible=false;rg.renderOrder=5;S.g.add(rg);
      S.ups.push((dt,S0)=>{const sw=W.st.swim;rg.visible=sw;if(!sw)return;const k=(S0.t*0.9)%1;rg.position.set(W.pos.x,0.07,W.pos.z);rg.scale.setScalar(1+k*1.1);rg.material.opacity=0.5*(1-k);});}
    /* ---------- makhluk ---------- */
    for(let i=0;i<Math.round(3*K());i++)W.addMob(S,{kind:'bird',variant:i,x:rnd(-20,20),z:rnd(-10,30),hx:rnd(-15,15),hz:rnd(0,30),r:rnd(8,14)});
    for(let i=0;i<Math.round(8*K());i++){const hx=rnd(-30,30),hz=rnd(-5,38);W.addMob(S,{kind:'butterfly',x:hx,z:hz,hx,hz,r:7,tint:pick(['#ffd1e0','#ffe9a8','#cfe6ff','#e6d2ff','#ffffff'])});}
    /* ---------- pintu keluar & minimap ---------- */
    S.exits.push({x:0,z:47.2,r:3.2,back:true,show:false,go:()=>W.story.exit('fallsBack')});
    S.mini={x0:-46,x1:46,z0:-46,z1:48,bg:'#78bf66',shapes:[{t:'r',x:1,z:16,w:3.4,h:64,col:'#d6bf92'},{t:'c',x:0,z:-31,r:16,col:'#4ab4cc'},{t:'c',x:-19,z:-31,r:3.6,col:'#8a867f'},{t:'r',x:0,z:-47,w:92,h:6,col:'#8a867f'}]};
  }
};
})();
