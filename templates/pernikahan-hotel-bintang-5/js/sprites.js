/* =====================================================================
   sprites.js — seni pixel prosedural (tanpa file gambar)
   Gaya sama dengan Digital War: sprite 18x26 piksel, 8 arah pandang,
   dengan garis tepi otomatis. Semua karakter TANPA WAJAH (tidak ada
   mata, hidung, atau mulut). Mempelai wanita: jilbab besar hitam + cadar
   hitam penuh. Hewan juga tanpa wajah.
   ===================================================================== */
(function(){
'use strict';
const W=window.W;
const CW=18,CH=26,NF=8,NROW=6,PX=0.082;
W.SPR={CW,CH,NF,NROW,PX};

/* ------------------------------------------------------------------ */
/*  MANUSIA                                                            */
/* ------------------------------------------------------------------ */
const DEF={
  skin:'#efc59a',hair:'#3a2a20',hairL:'#5b4332',
  top:'#e9e6df',topD:'#c8c3b8',bottom:'#3d4b8f',bottomD:'#2c3870',boot:'#4a3524',
  head:'hair',headC:'#222',headD:'#111',
  long:0,trim:null,belt:null,sash:null,glove:null,prop:null,outline:'#2b2233',fold:null
};

function buildHuman(spec){
  const s=Object.assign({},DEF,spec);
  const cv=document.createElement('canvas');cv.width=CW*NF;cv.height=CH*NROW;
  const ctx=cv.getContext('2d');
  let OX=0,OY=0;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(OX+x,OY+y,w,h);};
  const hand=s.glove||s.skin;
  const covered=s.head==='hijab'||s.head==='niqab';
  const niqab=s.head==='niqab';

  /* ---------- kepala ---------- */
  /* jenggot: di sepanjang rahang dan di bawah dagu (bukan di mulut); gaya 'tipis' | 'sedang' | 'lebat' */
  function beardFront(by,dx){
    /* hanya di sisi rahang dan menggantung di bawah dagu; tengah wajah (area mulut) dibiarkan bersih agar tidak terlihat seperti kumis */
    const c=s.beard,st=s.beardStyle||'sedang';
    if(st==='tipis'){R(5+dx,10+by,1,1,c);R(12,10+by,1,1,c);R(7+dx,11+by,4-dx,1,c);R(8+dx,12+by,2,1,c);}
    else if(st==='lebat'){R(5+dx,8+by,1,3,c);R(12,8+by,1,3,c);R(6+dx,10+by,1,1,c);R(11,10+by,1,1,c);R(6+dx,11+by,6-dx,1,c);R(6+dx,12+by,6-dx,1,c);R(7+dx,13+by,4-dx,1,c);}
    else{R(5+dx,9+by,1,2,c);R(12,9+by,1,2,c);R(6+dx,11+by,6-dx,1,c);R(7+dx,12+by,4-dx,1,c);}
  }
  function beardSide(by){
    const c=s.beard,st=s.beardStyle||'sedang';
    if(st==='tipis'){R(10,11+by,2,1,c);R(11,12+by,1,1,c);}
    else if(st==='lebat'){R(8,9+by,2,2,c);R(9,11+by,4,1,c);R(9,12+by,4,1,c);R(10,13+by,2,1,c);}
    else{R(8,9+by,1,2,c);R(9,11+by,4,1,c);R(10,12+by,2,1,c);}
  }
  /* kepala SERONG (q=1): menghadap kanan layar (kiri didapat dari pembalikan gambar).
     depan serong : wajah bergeser ke kanan, sisi belakang kepala (rambut/kain) tampak di kiri.
     belakang serong: belakang kepala tampak penuh, hanya sepotong pipi/telinga di tepi kanan; sambungan kain bergeser ke kiri. */
  function headFront(by,back,q){
    if(covered){
      R(4,3+by,10,9,s.headC);
      R(4,3+by,10,1,s.headD);                             /* garis atas kain */
      if(!back){
        if(q){
          if(niqab)R(8,8+by,5,1,s.headD);                 /* cadar: celah bergeser ke kanan */
          else{R(8,5+by,5,6,s.skin);R(8,5+by,5,1,s.headD);}
        }else{
          if(niqab)R(5,8+by,8,1,s.headD);                 /* cadar: tanpa mata, tanpa wajah */
          else{R(6,5+by,6,6,s.skin);R(6,5+by,6,1,s.headD);}   /* wajah polos tanpa fitur */
        }
      }else if(q){R(7,5+by,1,6,s.headD);if(!niqab)R(12,6+by,2,4,s.skin);else R(12,8+by,2,1,s.headD);}   /* sambungan kain ke kiri, sepotong pipi di kanan */
      else R(8,5+by,1,6,s.headD);
      return;
    }
    /* kulit + rambut sisi sesuai arah */
    const sk=()=>{if(!q)R(5,5+by,8,6,s.skin);else if(back)R(11,5+by,2,6,s.skin);else R(7,5+by,6,6,s.skin);};
    if(s.head==='peci'||s.head==='topi'||s.head==='sorban'){
      if(!q)R(5,5+by,8,6,s.skin);
      if(q){
        if(back){R(5,4+by,6,7,s.hair);R(11,5+by,2,6,s.skin);}
        else{R(7,5+by,6,6,s.skin);R(5,5+by,2,5,s.hair);}
      }else if(back){R(5,4+by,8,7,s.hair);}else{R(5,5+by,1,2,s.hair);R(12,5+by,1,2,s.hair);}
      if(s.head==='peci'){R(5,2+by,8,3,s.headC);R(5,4+by,8,1,s.headD);R(6,2+by,6,1,s.headD);}
      else if(s.head==='topi'){R(6,2+by,6,1,s.headC);R(5,3+by,8,2,s.headC);R(5,5+by,8,1,s.headD);}
      else{R(4,2+by,10,4,s.headC);R(4,4+by,10,1,s.headD);R(12,6+by,2,4,s.headC);R(11,3+by,1,3,s.headD);}
      if(s.beard&&!back)beardFront(by,q?2:0);
      return;
    }
    sk();
    R(5,3+by,8,3,s.hair);R(7,3+by,3,1,s.hairL);
    if(q){
      if(back)R(5,4+by,6,7,s.hair);else R(5,5+by,2,5,s.hair);
    }else if(back)R(5,4+by,8,7,s.hair);else{R(5,5+by,1,3,s.hair);R(12,5+by,1,3,s.hair);}
    if(s.beard&&!back)beardFront(by,q?2:0);
  }
  function headSide(by){
    if(covered){
      R(5,3+by,8,9,s.headC);R(3,6+by,3,12,s.headC);R(5,3+by,8,1,s.headD);R(4,8+by,1,8,s.headD);
      if(!niqab)R(11,5+by,2,6,s.skin);else R(10,8+by,3,1,s.headD);
      return;
    }
    R(6,5+by,7,6,s.skin);
    if(s.head==='peci'||s.head==='topi'||s.head==='sorban'){
      R(5,5+by,3,5,s.hair);
      if(s.head==='peci'){R(5,2+by,8,3,s.headC);R(5,4+by,8,1,s.headD);}
      else if(s.head==='topi'){R(6,2+by,6,1,s.headC);R(5,3+by,8,2,s.headC);}
      else{R(4,2+by,9,4,s.headC);R(4,4+by,9,1,s.headD);R(3,5+by,2,5,s.headC);}
    }else{R(5,3+by,8,3,s.hair);R(5,5+by,3,5,s.hair);R(7,3+by,3,1,s.hairL);}
    if(s.beard)beardSide(by);
  }

  /* ---------- badan bawah ---------- */
  function lower(p,by){
    if(s.long===0){
      const leg=(x,w,lift,bw)=>{const top=19+by,bot=24-lift;R(x,top,w,bot-top,s.bottom);R(x,bot-2,bw,2,s.boot);};
      leg(6,3,p.l||0,3);leg(9,3,p.r||0,3);
    }else if(s.long===1){                                   /* sarung / rok */
      R(5,19+by,8,4,s.bottom);R(5,19+by,8,1,s.bottomD);R(5,22+by,8,1,s.trim||s.bottomD);
      for(let i=0;i<4;i++)R(6+i*2,20+by,1,2,s.bottomD);
      R(6,23-(p.l||0),3,2,s.boot);R(9,23-(p.r||0),3,2,s.boot);
    }else{                                                  /* gamis / jubah panjang */
      const sw=(p.l||0)-(p.r||0);
      R(4,19+by,10,4,s.top);R(4,22+by,10,1,s.trim||s.topD);R(4+(sw>0?1:0),23,10-(sw?1:0),1,s.top);
      R(6,23,2,1,s.boot);R(10,23-(p.r||0?1:0),2,1,s.boot);
      R(8,19+by,1,4,s.fold||s.topD);
    }
  }

  /* pose DUDUK: paha mengarah ke depan (tampak pendek), betis menjuntai ke bawah; badan turun 2 piksel */
  function lowerSit(){
    if(s.long===0){R(5,21,4,2,s.bottom);R(9,21,4,2,s.bottom);R(5,21,8,1,s.bottomD);R(5,23,4,2,s.boot);R(9,23,4,2,s.boot);}
    else if(s.long===1){R(5,21,8,3,s.bottom);R(5,21,8,1,s.bottomD);R(5,23,8,1,s.trim||s.bottomD);R(6,23,3,2,s.boot);R(9,23,3,2,s.boot);}
    else{R(4,21,10,4,s.top);R(4,24,10,1,s.trim||s.topD);R(8,21,1,4,s.fold||s.topD);R(6,24,2,1,s.boot);R(10,24,2,1,s.boot);}
  }
  function lowerSitSide(){
    if(s.long===0){R(7,21,8,2,s.bottom);R(7,21,8,1,s.bottomD);R(12,23,4,2,s.boot);}
    else if(s.long===1){R(6,21,9,3,s.bottom);R(6,21,9,1,s.bottomD);R(6,23,9,1,s.trim||s.bottomD);R(13,23,3,2,s.boot);}
    else{R(5,21,10,4,s.top);R(5,24,10,1,s.trim||s.topD);R(14,23,2,2,s.boot);}
  }

  /* ---------- tubuh depan/belakang ---------- */
  function front(p,back,q){
    const by=p.by||0,dx=q?1:0;
    if(p.sit)lowerSit();else lower(p,by);
    if(covered){
      R(3+dx,10+by,12-dx,9,s.headC);                         /* khimar menjuntai */
      R(3+dx,18+by,12-dx,1,s.headD);
      if(s.fold)R(8,12+by,1,6,s.fold);else R(8,12+by,1,6,s.headD);
      R(5+dx,14+by,1,4,s.headD);R(12,14+by,1,4,s.headD);
      if(!back){
        R(3,19+by,2,1,hand);R(13,19+by,2,1,hand);            /* tangan di bawah khimar */
        if(s.prop==='stick')R(15,15+by,1,9,'#7a5233');
        if(s.prop==='bouquet'){R(6,16+by,6,3,'#fbf5ee');R(7,15+by,2,2,'#f3a8b8');R(10,15+by,2,2,'#fbf5ee');R(8,17+by,2,1,'#e8cfd6');R(8,19+by,2,2,'#5b8a5f');}
      }
      headFront(by,back,q);
      return;
    }
    /* badan pria / wanita tanpa khimar */
    R(7,11+by,4,1,s.skin);
    R(5+dx,12+by,8-dx,7,s.top);R(5+dx,12+by,8-dx,1,s.topD);
    if(!back){R(8,13+by,2,1,s.topD);R(9,14+by,1,5,s.topD);}
    if(s.pat==='batik')for(let yy=13;yy<=18;yy++)for(let xx=6+((yy&1)?0:1);xx<12;xx+=2)R(xx,yy+by,1,1,s.patC);   /* corak batik */
    if(s.suit&&!back){R(8,12+by,2,6,s.suit);R(7,12+by,1,1,s.suit);R(10,12+by,1,1,s.suit);if(s.tie)R(8,13+by,2,4,s.tie);}   /* jas: kemeja putih + dasi */
    if(s.belt)R(5+dx,18+by,8-dx,1,s.belt);
    if(s.sash){R(5+dx,12+by,3,1,s.sash);R(6+dx,13+by,2,3,s.sash);R(7+dx,16+by,2,2,s.sash);}
    const arm=(x,a,hid)=>{R(x,13+by+a,2,5,hid?s.topD:s.top);R(x,18+by+a,2,1,hand);};
    if(p.up){R(13,9+by,2,5,s.top);R(13,8+by,2,2,hand);}else arm(13,p.aR||0);
    arm(3+dx,p.aL||0,q);
    headFront(by,back,q);
    if(s.prop==='stick'&&!back)R(15,15+by,1,9,'#7a5233');
  }
  function side(p){
    const by=p.by||0;
    if(p.sit)lowerSitSide();
    else if(s.long===0){
      const leg=(x,off,lift)=>{const top=19+by,bot=24-lift;R(x+off,top,3,bot-top,s.bottom);R(x+off,bot-2,4,2,s.boot);};
      leg(7,p.bdx||0,p.bl||0);leg(7,p.fdx||0,p.fl||0);
    }else if(s.long===1){
      R(6,19+by,7,4,s.bottom);R(6,19+by,7,1,s.bottomD);R(6,22+by,7,1,s.trim||s.bottomD);
      R(7+(p.fdx||0),23-(p.fl||0),4,2,s.boot);
    }else{
      R(5,19+by,8,4,s.top);R(5,22+by,8,1,s.trim||s.topD);R(5+((p.fdx||0)>0?1:0),23,8,1,s.top);R(8+(p.fdx||0),23,3,1,s.boot);
    }
    if(covered){
      R(5,12+by,8,8,s.headC);
      R(10+(p.ad||0),17+by,2,2,hand);
    }else{
      R(6,12+by,7,7,s.top);R(6,12+by,7,1,s.topD);
      if(s.pat==='batik')for(let yy=13;yy<=18;yy++)for(let xx=7+((yy&1)?0:1);xx<12;xx+=2)R(xx,yy+by,1,1,s.patC);
      if(s.belt)R(6,18+by,7,1,s.belt);
      if(p.up){R(10,9+by,2,5,s.top);R(10,8+by,2,2,hand);}else{R(8+(p.ad||0),13+by,3,5,s.topD);R(8+(p.ad||0),18+by,3,1,hand);}
    }
    headSide(by);
    if(s.prop==='stick')R(12,15+by,1,9,'#7a5233');
  }
  function wave(f){
    const by=f?1:0;
    lower({},by);
    if(covered){
      R(3,10+by,12,9,s.headC);R(8,12+by,1,6,s.headD);R(5,14+by,1,4,s.headD);R(12,14+by,1,4,s.headD);
      R(3,19+by,2,1,hand);R(13,8+by,2,4,s.headC);R(13+(f?1:0),7+by,2,2,hand);
      headFront(by,false,0);return;
    }
    R(7,11+by,4,1,s.skin);R(5,12+by,8,7,s.top);R(5,12+by,8,1,s.topD);R(9,14+by,1,5,s.topD);
    if(s.belt)R(5,18+by,8,1,s.belt);
    R(3,13+by,2,5,s.top);R(3,18+by,2,1,hand);
    R(13,8+by,2,5,s.top);R(13+(f?1:0),6+by,2,2,hand);
    headFront(by,false,0);
  }

  /* ---------- pose (sama dengan Digital War) ---------- */
  const sidePoses=[
    {by:0},{by:1},
    {by:1,fdx:2,fl:0,bdx:-2,bl:1,ad:-2},{by:0,bl:2},{by:1,fdx:-2,fl:1,bdx:2,ad:2},{by:0,fl:2},
    {by:0,fdx:2,fl:2,bdx:-1,bl:1,up:true},{by:0,fdx:1,bdx:-1,ad:1}];
  const fbPoses=[
    {by:0},{by:1},
    {by:1,l:1,aL:1,aR:-1},{by:0},{by:1,r:1,aL:-1,aR:1},{by:0},
    {by:0,l:2,r:1,up:true},{by:0,aL:-1,aR:-1}];
  for(let f=0;f<NF;f++){
    OX=f*CW;OY=0;side(sidePoses[f]);
    OX=f*CW;OY=CH;front(fbPoses[f],false,0);
    OX=f*CW;OY=CH*2;front(fbPoses[f],true,0);
    OX=f*CW;OY=CH*3;front(fbPoses[f],false,1);
    OX=f*CW;OY=CH*4;front(fbPoses[f],true,1);
  }
  OY=CH*5;OX=0;wave(0);OX=CW;wave(1);
  /* pose duduk di baris yang sama (kolom 2..6 = samping, depan, belakang, depan-serong, belakang-serong) */
  {const sp={by:2,sit:true};
   OX=2*CW;side(Object.assign({ad:1},sp));
   OX=3*CW;front(sp,false,0);OX=4*CW;front(sp,true,0);OX=5*CW;front(sp,false,1);OX=6*CW;front(sp,true,1);}

  outline(ctx,cv,CW,CH,s.outline);
  return {cv,cols:NF,rows:NROW,fw:CW,fh:CH,px:PX,kind:'human'};
}

/* garis tepi 1 piksel di sekeliling bentuk (per frame) */
function outline(ctx,cv,fw,fh,color){
  const Wd=cv.width,H=cv.height,im=ctx.getImageData(0,0,Wd,H),d=im.data,out=new Uint8ClampedArray(d);
  const c=new THREE.Color(color);const r=Math.round(c.r*255),g=Math.round(c.g*255),b=Math.round(c.b*255);
  for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){
    const i=(y*Wd+x)*4;if(d[i+3]>0)continue;
    const cx=x%fw,cy=y%fh;let near=false;
    if(cx>0&&d[i-4+3]>0)near=true;if(cx<fw-1&&d[i+4+3]>0)near=true;
    if(cy>0&&d[i-Wd*4+3]>0)near=true;if(cy<fh-1&&d[i+Wd*4+3]>0)near=true;
    if(near){out[i]=r;out[i+1]=g;out[i+2]=b;out[i+3]=255;}
  }
  im.data.set(out);ctx.putImageData(im,0,0);
}

/* ------------------------------------------------------------------ */
/*  HEWAN (tanpa wajah)                                                */
/* ------------------------------------------------------------------ */
function buildAnimal(kind,variant){
  const defs=ANIMALS[kind];const pal=defs.pal[variant%defs.pal.length];
  const cv=document.createElement('canvas');cv.width=defs.fw*defs.cols;cv.height=defs.fh;
  const ctx=cv.getContext('2d');let OX=0;
  const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(OX+x,y,w,h);};
  for(let f=0;f<defs.cols;f++){OX=f*defs.fw;defs.draw(f,R,pal);}
  outline(ctx,cv,defs.fw,defs.fh,defs.outline||'#3a2c2c');
  return {cv,cols:defs.cols,rows:1,fw:defs.fw,fh:defs.fh,px:defs.px||0.085,kind:'animal'};
}

const ANIMALS={
  /* ---- kelinci: 0 duduk, 1 telinga bergerak, 2 lompat naik, 3 mendarat, 4 makan, 5 waspada ---- */
  rabbit:{fw:16,fh:14,cols:6,px:0.085,outline:'#4a3a3a',
    pal:[{b:'#f6f2ea',d:'#d6cfc1',e:'#f0a9b5'},{b:'#b98a5c',d:'#8f6640',e:'#e9b9a0'},{b:'#a9a9b3',d:'#80808c',e:'#e2b6c0'},{b:'#efe3cf',d:'#c9a77a',e:'#f0b0a8'}],
    draw(f,R,c){
      if(f===0||f===1){
        R(3,6,8,6,c.b);R(2,8,4,5,c.b);R(3,11,4,2,c.d);R(1,9,2,2,'#ffffff');
        R(9,4,5,5,c.b);R(10,11,3,2,c.b);R(4,12,6,1,c.d);
        if(f===0){R(10,0,2,5,c.b);R(12,1,2,4,c.b);R(10,1,1,3,c.e);R(12,2,1,2,c.e);}
        else{R(10,0,2,4,c.b);R(10,1,1,2,c.e);R(12,3,3,2,c.b);R(12,3,2,1,c.e);}
      }else if(f===2){
        R(2,5,9,5,c.b);R(0,8,4,2,c.b);R(1,6,2,2,'#fff');R(10,3,5,4,c.b);R(10,9,4,2,c.b);R(3,10,3,2,c.d);
        R(8,0,2,3,c.b);R(10,1,3,2,c.b);R(9,1,1,1,c.e);
      }else if(f===3){
        R(3,8,9,4,c.b);R(2,10,4,3,c.d);R(1,10,2,2,'#fff');R(10,6,5,4,c.b);R(11,2,2,4,c.b);R(13,3,2,3,c.b);R(11,3,1,2,c.e);R(10,11,4,2,c.b);
      }else if(f===4){
        R(3,5,8,6,c.b);R(2,7,4,5,c.b);R(3,10,4,2,c.d);R(1,8,2,2,'#fff');R(10,8,5,4,c.b);R(10,4,2,4,c.b);R(12,5,2,3,c.b);R(10,5,1,2,c.e);R(4,12,6,1,c.d);R(9,11,3,2,c.b);
      }else{
        R(4,5,6,8,c.b);R(3,9,3,4,c.b);R(2,10,2,2,'#fff');R(8,2,5,4,c.b);R(9,0,2,3,c.b);R(11,0,2,3,c.b);R(9,0,1,2,c.e);R(10,9,3,4,c.b);R(5,12,6,1,c.d);
      }
    }},
  /* ---- bebek: 0 mengapung, 1 mengapung bob, 2 jalan1, 3 jalan2, 4 mencelup ---- */
  duck:{fw:14,fh:12,cols:5,px:0.085,outline:'#4a3a2a',
    pal:[{b:'#f7f4ee',d:'#d9d2c2',k:'#f2a23a',w:'#c9c2b2'},{b:'#a98a62',d:'#7d6445',k:'#f2a23a',w:'#6e563a'}],
    draw(f,R,c){
      const body=(y)=>{R(2,y+4,9,5,c.b);R(1,y+3,3,3,c.b);R(3,y+7,7,2,c.d);R(2,y+5,5,2,c.w);};
      if(f===4){R(2,5,9,5,c.b);R(3,8,7,2,c.d);R(1,4,3,3,c.b);R(10,7,3,3,c.b);R(12,9,2,2,c.k);}
      else{
        body(f===1?1:0);
        const y=f===1?1:0;R(9,y,3,5,c.b);R(9,y,3,1,c.b);R(12,y+2,2,2,c.k);
        if(f>=2){R(5,10,2,2,c.k);R(8+(f===3?1:0),10,2,2,c.k);}
      }
    }},
  /* ---- burung: 0 hinggap, 1 sayap naik, 2 sayap tengah, 3 sayap turun ---- */
  bird:{fw:10,fh:8,cols:4,px:0.07,outline:'#3a2c2c',
    pal:[{b:'#9a7a58',d:'#6f5438',w:'#c9ab84'},{b:'#6ab0e0',d:'#3f7fb0',w:'#f4ecd8'},{b:'#e07a6a',d:'#a8483c',w:'#f6d6c4'},{b:'#e8c44a',d:'#b08c20',w:'#fff2b0'}],
    draw(f,R,c){
      R(2,3,5,3,c.b);R(5,2,3,3,c.b);R(0,4,3,1,c.d);R(3,5,3,1,c.w);R(8,3,1,1,'#f2a23a');
      if(f===0){R(3,3,3,2,c.d);R(4,6,1,2,'#8a6a4a');R(6,6,1,2,'#8a6a4a');}
      else if(f===1){R(2,0,3,3,c.d);R(3,1,2,2,c.w);}
      else if(f===2){R(2,2,4,1,c.d);R(3,3,3,1,c.d);}
      else{R(2,5,4,2,c.d);R(3,6,3,2,c.w);}
    }},
  /* ---- kupu-kupu (putih/abu supaya bisa diwarnai): 0 sayap terbuka, 1 tertutup ---- */
  butterfly:{fw:9,fh:7,cols:2,px:0.07,outline:null,
    pal:[{}],
    draw(f,R){
      if(f===0){R(0,0,4,4,'#ffffff');R(5,0,4,4,'#ffffff');R(1,4,3,3,'#e6e6e6');R(5,4,3,3,'#e6e6e6');R(4,1,1,5,'#6a5a5a');R(1,1,2,1,'#cfcfcf');R(6,1,2,1,'#cfcfcf');}
      else{R(3,0,3,5,'#ffffff');R(4,0,1,6,'#6a5a5a');R(3,5,3,2,'#e6e6e6');}
    }},
  /* ---- kucing: 0 duduk, 1 ekor bergoyang, 2 jalan1, 3 jalan2, 4 tidur meringkuk ---- */
  cat:{fw:16,fh:14,cols:5,px:0.085,outline:'#3a2c2c',
    pal:[{b:'#d9913f',d:'#a8672a',l:'#f3c58a'},{b:'#8f8f99',d:'#666672',l:'#c9c9d2'},{b:'#2f2d33',d:'#1c1b20',l:'#55525c'}],
    draw(f,R,c){
      if(f===0||f===1){
        R(3,6,7,7,c.b);R(4,9,5,4,c.l);R(9,3,5,5,c.b);R(9,1,2,3,c.b);R(12,1,2,3,c.b);R(10,2,1,1,c.l);R(13,2,1,1,c.l);
        R(3,5,2,1,c.d);R(5,6,1,3,c.d);R(7,6,1,3,c.d);R(10,11,3,2,c.b);
        if(f===0){R(1,10,3,2,c.b);R(0,8,2,3,c.b);}else{R(1,11,3,2,c.b);R(0,12,3,1,c.b);R(-0,9,0,0,c.b);}
      }else if(f===2||f===3){
        R(1,5,10,4,c.b);R(2,6,8,2,c.l);R(10,3,5,4,c.b);R(10,1,2,3,c.b);R(13,1,2,3,c.b);R(0,3,2,4,c.b);
        R(2,5,1,3,c.d);R(5,5,1,3,c.d);
        if(f===2){R(2,9,2,4,c.d);R(8,9,2,4,c.b);R(5,9,2,3,c.b);R(10,9,2,3,c.d);}
        else{R(3,9,2,3,c.b);R(7,9,2,4,c.d);R(5,9,2,4,c.b);R(11,9,2,4,c.d);}
      }else{
        R(2,8,12,5,c.b);R(3,9,9,3,c.l);R(11,7,4,5,c.b);R(11,5,2,3,c.b);R(3,8,1,3,c.d);R(6,8,1,3,c.d);R(1,10,3,3,c.b);R(0,9,2,2,c.d);
      }
    }},
  /* ---- kambing: 0 berdiri, 1 jalan1, 2 jalan2, 3 merumput ---- */
  goat:{fw:18,fh:14,cols:4,px:0.09,outline:'#4a3c34',
    pal:[{b:'#f2ede4',d:'#cfc6b6',h:'#c9b98f'},{b:'#a97d55',d:'#7d5a3a',h:'#d8c9a0'}],
    draw(f,R,c){
      const body=()=>{R(3,4,10,5,c.b);R(3,8,10,1,c.d);R(2,5,2,3,c.d);};
      body();
      if(f===3){R(12,7,4,4,c.b);R(14,5,2,3,c.h);R(15,7,2,1,c.b);}
      else{R(12,2,4,5,c.b);R(12,0,1,3,c.h);R(14,0,1,3,c.h);R(15,5,2,2,c.b);R(11,5,2,2,c.d);}
      const lg=(x,y,h,col)=>R(x,y,2,h,col);
      if(f===1){lg(3,9,4,c.d);lg(5,9,5,c.b);lg(10,9,5,c.d);lg(12,9,4,c.b);}
      else if(f===2){lg(3,9,5,c.b);lg(5,9,4,c.d);lg(10,9,4,c.b);lg(12,9,5,c.d);}
      else{lg(3,9,5,c.d);lg(5,9,5,c.b);lg(10,9,5,c.b);lg(12,9,5,c.d);}
      R(3,13,2,1,'#3a2c2c');R(5,13,2,1,'#3a2c2c');R(10,13,2,1,'#3a2c2c');R(12,13,2,1,'#3a2c2c');
    }}
};

/* ------------------------------------------------------------------ */
/*  API                                                                */
/* ------------------------------------------------------------------ */
const humanCache={},animalCache={};
W.sprites={
  human(spec){const k=JSON.stringify(spec);return humanCache[k]||(humanCache[k]=finish(buildHuman(spec)));},
  animal(kind,variant){const k=kind+':'+(variant|0);return animalCache[k]||(animalCache[k]=finish(buildAnimal(kind,variant|0)));},
  animalKinds:Object.keys(ANIMALS)
};
function finish(sh){
  const t=new THREE.CanvasTexture(sh.cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
  t.repeat.set(1/sh.cols,1/sh.rows);sh.tex=t;
  sh.geo=new THREE.PlaneGeometry(sh.fw*sh.px,sh.fh*sh.px).translate(0,sh.fh*sh.px/2-(sh.kind==='human'?2:sh.kind==='single'?0:1)*sh.px,0);
  return sh;
}

/* ------------------------------------------------------------------ */
/*  DAFTAR PENAMPILAN                                                  */
/* ------------------------------------------------------------------ */
const P={
  /* tamu (pemain) */
  tamuA:{name:'Koko Putih',top:'#f1ede3',topD:'#cfc9b8',bottom:'#2f3a52',bottomD:'#222b40',head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#2b2018',long:0,belt:'#8a6a3a',skin:'#e8bd90'},
  tamuB:{name:'Kemeja Hijau',top:'#7fa38b',topD:'#5f8670',bottom:'#e7dcc4',bottomD:'#cdbf9e',head:'hair',hair:'#2b2018',hairL:'#4a382a',long:0,skin:'#d9a97c'},
  tamuC:{name:'Sarung',top:'#f4efe6',topD:'#d3ccbb',bottom:'#8a6f4a',bottomD:'#6c5538',head:'topi',headC:'#f3efe4',headD:'#cbc3b0',hair:'#3a2a20',long:1,trim:'#c9a24b',skin:'#efc59a'},
  tamuD:{name:'Gamis Sage',top:'#7a9a7e',topD:'#5f7e63',head:'hijab',headC:'#cfd8c8',headD:'#a9b8a3',long:2,trim:'#c9a24b',skin:'#f0cba4',fold:'#b6c4b0'},
  tamuE:{name:'Gamis Rose',top:'#c98ea0',topD:'#a96f82',head:'hijab',headC:'#f0e2e5',headD:'#d3bec4',long:2,trim:'#f4d9a6',skin:'#e6b894',fold:'#dccace'},
  tamuF:{name:'Gamis Navy',top:'#6a7fa8',topD:'#4f6286',head:'hijab',headC:'#3e4d70',headD:'#2a3652',long:2,trim:'#d6c28a',skin:'#efc59a',fold:'#566892'}
};
const SK='#1f1c24',SKD='#0f0d12',DK='#23232b',DKD='#15151b',WH='#f6f3ea',WHD='#d9d3c1',BL='#3f5f8f',BLD='#2d4770';
Object.assign(P,{
  /* jubah (pria): kopiah putih / songkok hitam / sorban */
  jubahPutih:{name:'Jubah Putih',beardStyle:'sedang',beard:'rgba(36,32,42,0.58)',top:WH,topD:WHD,long:2,trim:'#d7c48f',head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#2b2018',skin:'#e0b184',boot:'#8a6a3a'},
  jubahSongkok:{name:'Jubah Songkok',beardStyle:'tipis',beard:'rgba(36,32,42,0.58)',top:WH,topD:WHD,long:2,trim:'#d7c48f',head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#d3a174',boot:'#8a6a3a'},
  jubahHitam:{name:'Jubah Hitam',beardStyle:'lebat',beard:'rgba(36,32,42,0.58)',top:DK,topD:DKD,long:2,trim:'#8a7a5a',head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#d9a97c',boot:'#0f0d12',outline:'#4a4757'},
  jubahSorban:{name:'Jubah Sorban',beardStyle:'lebat',beard:'rgba(36,32,42,0.58)',top:DK,topD:DKD,long:2,trim:'#8a7a5a',head:'sorban',headC:'#f3f1ea',headD:'#cbc6b4',hair:'#2b2018',skin:'#cf9d70',boot:'#0f0d12',outline:'#4a4757'},
  jubahBiru:{name:'Jubah Biru',beardStyle:'tipis',beard:'rgba(36,32,42,0.58)',top:BL,topD:BLD,long:2,trim:'#d6c28a',head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#2b2018',skin:'#e3b68a',boot:'#3a2a1a'},
  jubahBiruSongkok:{name:'Jubah Biru 2',beardStyle:'sedang',beard:'rgba(36,32,42,0.58)',top:BL,topD:BLD,long:2,trim:'#d6c28a',head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#d3a174',boot:'#3a2a1a'},
  /* batik & jas */
  batikCoklat:{name:'Batik Cokelat',top:'#7a4a28',topD:'#5a3519',pat:'batik',patC:'#e2b968',bottom:DK,bottomD:DKD,long:0,head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#d9a97c'},
  batikBiru:{name:'Batik Biru',top:'#2f4a7a',topD:'#1f3358',pat:'batik',patC:'#9fc0e8',bottom:'#2a2e38',bottomD:'#1c1f26',long:0,head:'hair',hair:'#2b2018',hairL:'#4a382a',skin:'#e0b184'},
  jasHitam:{name:'Jas Hitam',top:'#1d1f27',topD:'#101218',suit:'#f4f1ea',tie:'#8a1f2e',bottom:'#1d1f27',bottomD:'#101218',long:0,head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#e0b184',boot:'#0f0d12',outline:'#4a4757'},
  jasNavy:{name:'Jas Navy',top:'#233a63',topD:'#17284a',suit:'#f4f1ea',tie:'#c9a24b',bottom:'#233a63',bottomD:'#17284a',long:0,head:'hair',hair:'#2b2018',hairL:'#4a382a',skin:'#d9a97c',boot:'#14181f'},
  /* baju polos */
  bajuHitam:{name:'Baju Hitam',top:'#22222a',topD:'#14141a',bottom:'#2a2e38',bottomD:'#1c1f26',long:0,head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#d9a97c',belt:'#8a6a3a',outline:'#4a4757'},
  bajuPutih:{name:'Baju Putih',top:WH,topD:WHD,bottom:'#e9e2d0',bottomD:'#cfc6b0',long:0,head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#3a2a20',skin:'#e8bd90',belt:'#c9a24b'},
  /* wanita: cadar (tanpa wajah) hitam & biru, hijab polos */
  cadarHitam:{name:'Cadar Hitam',head:'niqab',headC:'#17161c',headD:'#08070b',top:'#17161c',topD:'#0c0b10',fold:'#2f2d38',trim:'#2c2a35',glove:'#17161c',long:2,boot:'#0c0b10',skin:'#17161c',outline:'#4a4757'},
  cadarBiru:{name:'Cadar Biru',head:'niqab',headC:'#2c4a7e',headD:'#1b3157',top:'#2c4a7e',topD:'#1b3157',fold:'#3f6199',trim:'#1b3157',glove:'#2c4a7e',long:2,boot:'#14233f',skin:'#2c4a7e',outline:'#5a7ab0'},
  hijabPutih:{name:'Hijab Putih',top:'#f3f0e8',topD:'#d6d0be',head:'hijab',headC:'#f8f6f0',headD:'#d9d3c3',long:2,trim:'#c9a24b',skin:'#f0cba4',fold:'#e3dfd2'},
  hijabHitam:{name:'Hijab Hitam',top:DK,topD:DKD,head:'hijab',headC:'#2a2a33',headD:'#16161c',long:2,trim:'#8a7a5a',skin:'#efc59a',fold:'#3a3a45',outline:'#4a4757'},
  /* kakek & nenek: rambut uban, jenggot putih, bertongkat */
  kakekKoko:{name:'Kakek Koko',beardStyle:'sedang',top:'#efe9da',topD:'#cbc3ae',bottom:'#3a4256',bottomD:'#2a3144',head:'peci',headC:SK,headD:SKD,hair:'#d9d9d9',beard:'#e8e8e8',long:0,belt:'#6a5a3a',skin:'#d3a174',prop:'stick'},
  kakekJubah:{name:'Kakek Jubah',beardStyle:'lebat',top:WH,topD:WHD,long:2,trim:'#cdbb86',head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#dcdcdc',beard:'#ececec',skin:'#cf9d70',boot:'#6a5a3a',prop:'stick'},
  kakekSarung:{name:'Kakek Sarung',beardStyle:'tipis',top:'#d8cba8',topD:'#b8aa84',bottom:'#6a4a3a',bottomD:'#4f362a',long:1,trim:'#c9a24b',head:'peci',headC:SK,headD:SKD,hair:'#cfcfcf',beard:'#e4e4e4',skin:'#c9966a',prop:'stick'},
  kakekBatik:{name:'Kakek Batik',top:'#6a4a2a',topD:'#4f351c',pat:'batik',patC:'#d9b66a',bottom:'#2a2e38',bottomD:'#1c1f26',long:0,head:'peci',headC:SK,headD:SKD,hair:'#d0d0d0',skin:'#d3a174',prop:'stick'},
  kakekSorban:{name:'Kakek Sorban',beardStyle:'lebat',top:'#8a8f98',topD:'#6a6f78',long:2,trim:'#8a7a5a',head:'sorban',headC:'#f3f1ea',headD:'#cbc6b4',hair:'#cfcfcf',beard:'#f0f0f0',skin:'#cf9d70',boot:'#2a2018',prop:'stick'},
  kakekUban:{name:'Kakek Uban',beardStyle:'sedang',top:'#6f7f52',topD:'#55633c',bottom:'#4a4f5a',bottomD:'#363a44',long:0,head:'hair',hair:'#e6e6e6',hairL:'#ffffff',beard:'#f0f0f0',skin:'#d9a97c',prop:'stick'},
  nenekPutih:{name:'Nenek Putih',top:'#f0ede6',topD:'#d6d0be',head:'hijab',headC:'#f7f5ef',headD:'#d9d3c3',long:2,trim:'#c9a24b',skin:'#e0b184',fold:'#e3dfd2',prop:'stick'},
  nenekUngu:{name:'Nenek Ungu',top:'#8a6aa0',topD:'#6a4f80',head:'hijab',headC:'#e0d3ec',headD:'#bfb0d0',long:2,trim:'#d9c28a',skin:'#e0b184',fold:'#cfc0df',prop:'stick'},
  nenekAbu:{name:'Nenek Abu',top:'#7e8794',topD:'#5f6874',head:'hijab',headC:'#d9dde3',headD:'#b6bcc6',long:2,trim:'#c9a24b',skin:'#d9a97c',fold:'#c4cad2',prop:'stick'},
  nenekCoklat:{name:'Nenek Cokelat',top:'#8a6a4a',topD:'#6a4f34',head:'hijab',headC:'#eadbc2',headD:'#c9b898',long:2,trim:'#c9a24b',skin:'#d9a97c',fold:'#dccbae',prop:'stick'},
  /* berjubah tanpa jenggot */
  jubahPutihPolos:{name:'Jubah Putih Polos',top:WH,topD:WHD,long:2,trim:'#d7c48f',head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#e0b184',boot:'#8a6a3a'},
  jubahHitamPolos:{name:'Jubah Hitam Polos',top:DK,topD:DKD,long:2,trim:'#8a7a5a',head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#2b2018',skin:'#e3b68a',boot:'#0f0d12',outline:'#4a4757'},
  jubahBiruPolos:{name:'Jubah Biru Polos',top:BL,topD:BLD,long:2,trim:'#d6c28a',head:'peci',headC:SK,headD:SKD,hair:'#2b2018',skin:'#e8bd90',boot:'#3a2a1a'},
  jubahKremPolos:{name:'Jubah Krem Polos',top:'#e6dcc4',topD:'#c7bb9d',long:2,trim:'#b59a5a',head:'topi',headC:'#f8f5ee',headD:'#d3ccb9',hair:'#2b2018',skin:'#d9a97c',boot:'#6a4a2a'},
  gamisBiru:{name:'Gamis Biru',top:BL,topD:BLD,head:'hijab',headC:'#d7e2f3',headD:'#b3c3dd',long:2,trim:'#d6c28a',skin:'#efc59a',fold:'#c3d1e8'}
});
W.PLAYER_LOOKS=[P.tamuA,P.tamuB,P.tamuC,P.tamuD,P.tamuE,P.tamuF,
  P.jubahPutih,P.jubahSongkok,P.jubahHitam,P.jubahSorban,P.jubahBiru,P.jubahBiruSongkok,
  P.batikCoklat,P.batikBiru,P.jasHitam,P.jasNavy,P.bajuHitam,P.bajuPutih,
  P.cadarHitam,P.cadarBiru,P.hijabPutih,P.hijabHitam,P.gamisBiru,
  P.kakekKoko,P.kakekJubah,P.kakekSarung,P.kakekBatik,P.kakekSorban,P.kakekUban,
  P.nenekPutih,P.nenekUngu,P.nenekAbu,P.nenekCoklat,
  P.jubahPutihPolos,P.jubahHitamPolos,P.jubahBiruPolos,P.jubahKremPolos];
W.LOOKS={
  /* mempelai */
  groom:{top:'#f7f3ea',topD:'#d9d2c0',bottom:'#e9e2d0',bottomD:'#cfc6b0',long:1,trim:'#c9a24b',head:'peci',headC:'#1a171d',headD:'#0d0b0f',hair:'#241a14',belt:'#c9a24b',sash:'#c9a24b',skin:'#e9bf93'},
  /* jilbab besar hitam + cadar hitam penuh, tanpa wajah, tanpa mata */
  bride:{head:'niqab',headC:'#17161c',headD:'#08070b',top:'#17161c',topD:'#0c0b10',fold:'#2f2d38',trim:'#2c2a35',glove:'#17161c',long:2,boot:'#0c0b10',skin:'#17161c',prop:'bouquet',outline:'#4a4757'},
  /* warga */
  salim:{top:'#9b7a54',topD:'#7b5d3c',bottom:'#4a5a78',bottomD:'#38465f',long:1,trim:'#d8c18a',head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#8a8a8a',belt:'#5a3d22',skin:'#d9a97c'},
  dito:{top:'#d9544a',topD:'#a93c34',bottom:'#3a5a8a',bottomD:'#2a4468',long:0,head:'topi',headC:'#f7efe0',headD:'#d9cdb5',hair:'#2b2018',skin:'#e3b68a'},
  hasan:{top:'#e9e5d8',topD:'#c5bfaa',bottom:'#6a7a8a',bottomD:'#4f5d6c',long:1,trim:'#9a8a6a',head:'topi',headC:'#f8f5ee',headD:'#d6cfbd',hair:'#bdbdbd',prop:'stick',skin:'#d3a174'},
  rina:{top:'#d98aa0',topD:'#b66d84',head:'hijab',headC:'#f4dde3',headD:'#d9b8c1',long:2,trim:'#f4d9a6',skin:'#efc59a',fold:'#e3c6cd'},
  bayu:{top:'#4f7355',topD:'#3b5640',bottom:'#6a5a3a',bottomD:'#4f432b',long:0,head:'topi',headC:'#d8c27a',headD:'#b09a52',hair:'#2b2018',skin:'#c9966a',boot:'#2a2018'},
  rani:{top:'#7a9a7e',topD:'#5c7a60',head:'hijab',headC:'#e8efe3',headD:'#c2cfbc',long:2,trim:'#c9a24b',skin:'#f0cba4',fold:'#cdd9c7'},
  siti:{top:'#c78a4a',topD:'#a06b32',head:'hijab',headC:'#f1e3c4',headD:'#d3c19a',long:2,trim:'#8a5a2a',skin:'#e8bd90',fold:'#e0d0aa'},
  umar:{top:'#f5f1e8',topD:'#d3ccba',bottom:'#2f3a52',bottomD:'#222b40',long:0,head:'sorban',headC:'#f3f1ea',headD:'#cbc6b4',hair:'#9a9a9a',skin:'#cf9d70',belt:'#6a5a3a'},
  anton:{top:'#6a3d52',topD:'#4f2c3d',bottom:'#2f2a36',bottomD:'#1f1b25',long:0,head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#2b2018',skin:'#e0b184',belt:'#c9a24b'},
  bapakP:{top:'#8a6a3a',topD:'#6b5029',bottom:'#2f2a36',bottomD:'#1f1b25',long:0,head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#7a7a7a',trim:'#c9a24b',skin:'#d9a97c',sash:'#c9a24b'},
  ibuP:{top:'#8a7a4a',topD:'#6b5d36',head:'hijab',headC:'#e9dfc2',headD:'#c9bd9a',long:2,trim:'#c9a24b',skin:'#ecc49c',fold:'#d9ceac'},
  bapakW:{top:'#5f7e6a',topD:'#486050',bottom:'#2f2a36',bottomD:'#1f1b25',long:0,head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#8a8a8a',trim:'#c9a24b',skin:'#d3a174',sash:'#d9c28a'},
  ibuW:{top:'#7a8fb0',topD:'#5d7090',head:'hijab',headC:'#dfe5ef',headD:'#b6c0d2',long:2,trim:'#c9a24b',skin:'#efc59a',fold:'#c8d0de'},
  foto:{top:'#2f3640',topD:'#1f242b',bottom:'#2a2e36',bottomD:'#1c1f25',long:0,head:'hair',hair:'#2b2018',hairL:'#4a382a',skin:'#d9a97c',belt:'#555',prop:null},
  anak1:{top:'#f2c14e',topD:'#c99a2f',bottom:'#4a6a9a',bottomD:'#36506f',long:0,head:'hair',hair:'#2b2018',hairL:'#4a382a',skin:'#e3b68a'},
  anak2:{top:'#e58aa8',topD:'#bf6a86',head:'hijab',headC:'#f6e3ea',headD:'#dabfca',long:2,trim:'#fff',skin:'#f0cba4',fold:'#e8cdd7'},
  tamu1:{top:'#6a8fa8',topD:'#4f7186',bottom:'#e5dcc6',bottomD:'#c9bd9d',long:0,head:'peci',headC:'#1f1c24',headD:'#0f0d12',hair:'#2b2018',skin:'#d9a97c'},
  tamu2:{top:'#b86a5a',topD:'#935044',head:'hijab',headC:'#f1ddd6',headD:'#d3bab0',long:2,trim:'#f4d9a6',skin:'#e6b894',fold:'#e1c8bf'},
  tamu3:{top:'#58705a',topD:'#415543',head:'hijab',headC:'#d9e2d4',headD:'#b3c0ad',long:2,trim:'#c9a24b',skin:'#ecc49c',fold:'#c6d3c0'},
  /* staf hotel & petugas ruang (template hotel bintang lima) */
  sinta:{top:'#1c2547',topD:'#121832',head:'hijab',headC:'#f4ede0',headD:'#d6cbb6',long:2,trim:'#d9b95a',skin:'#efc59a',fold:'#e2d8c4',belt:'#d9b95a'},
  doorman:{top:'#2b2236',topD:'#1a1424',bottom:'#2b2236',bottomD:'#1a1424',long:1,trim:'#d9b95a',head:'topi',headC:'#2b2236',headD:'#1a1424',hair:'#4a4a4a',belt:'#d9b95a',sash:'#d9b95a',skin:'#d3a174'},
  bellboy:{top:'#8c3a52',topD:'#64283b',bottom:'#2b2236',bottomD:'#1a1424',long:0,trim:'#d9b95a',head:'topi',headC:'#8c3a52',headD:'#64283b',hair:'#2b2018',belt:'#d9b95a',skin:'#e3b68a'},
  ushP:{top:'#1f2a24',topD:'#121a16',bottom:'#1f2a24',bottomD:'#121a16',long:1,trim:'#d9b95a',head:'peci',headC:'#1f2a24',headD:'#0f1512',hair:'#2b2018',belt:'#d9b95a',sash:'#1f5a4a',skin:'#d9a97c'},
  ushW:{top:'#1f5a4a',topD:'#164236',head:'hijab',headC:'#f1ece0',headD:'#cfc8b6',long:2,trim:'#d9b95a',skin:'#efc59a',fold:'#ddd6c4',belt:'#d9b95a'},
  joko:{top:'#e9e2cf',topD:'#c9c0a6',bottom:'#3a3a48',bottomD:'#272733',long:0,head:'peci',headC:'#2b2236',headD:'#16111d',hair:'#2b2018',belt:'#8a6a4a',skin:'#cf9d70'},
  laila:{top:'#a8486a',topD:'#7c3250',head:'hijab',headC:'#f6e3ea',headD:'#dab5c2',long:2,trim:'#d9b95a',skin:'#efc59a',fold:'#ead0da',belt:'#d9b95a'},
  dian:{top:'#c79a5a',topD:'#9a7438',bottom:'#2f2a36',bottomD:'#1f1b25',long:0,head:'hijab',headC:'#2b2236',headD:'#16111d',trim:'#d9b95a',skin:'#e8bd90',fold:'#3a3246',prop:null}
};
/* ------------------------------------------------------------------ */
/*  KOMPOSISI TAMPILAN & GAMBAR UNGGAHAN (dipakai game dan studio)      */
/* ------------------------------------------------------------------ */
/* id tampilan: kunci W.LOOKS (mis. 'salim') atau 'p0'..'pN' (W.PLAYER_LOOKS) */
const ALL_LOOKS={};
Object.keys(W.LOOKS).forEach(k=>{ALL_LOOKS[k]=W.LOOKS[k];});
W.PLAYER_LOOKS.forEach((sp,i)=>{ALL_LOOKS['p'+i]=sp;});
const HEX=/^#[0-9a-f]{6}$/i;
function hexRgb(h){h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16));}
function mixHex(a,b,t){const A=hexRgb(a),B=hexRgb(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
W.sprites.lookList=function(){
  const out=[];
  Object.keys(W.LOOKS).forEach(k=>out.push({id:k,label:'Warga · '+k,group:'Karakter bawaan cerita'}));
  W.PLAYER_LOOKS.forEach((sp,i)=>out.push({id:'p'+i,label:sp.name||('Tamu '+(i+1)),group:'Pilihan penampilan tamu'}));
  return out;
};
W.sprites.lookSpec=id=>Object.assign({},ALL_LOOKS[id]||W.LOOKS.salim);
/* warna: {kulit,rambut,baju,bawahan,sepatu,penutup,jenggot,kepala,panjang,tongkat}; bayangan (topD, dst.) diturunkan otomatis */
W.sprites.compose=function(base,o){
  const spec=typeof base==='object'&&base?Object.assign({},base):W.sprites.lookSpec(base);
  if(!o||typeof o!=='object')return spec;
  const ok=v=>typeof v==='string'&&HEX.test(v);
  if(ok(o.kulit))spec.skin=o.kulit;
  if(ok(o.rambut)){spec.hair=o.rambut;spec.hairL=mixHex(o.rambut,'#ffffff',.2);}
  if(ok(o.baju)){spec.top=o.baju;spec.topD=mixHex(o.baju,'#000000',.2);}
  if(ok(o.bawahan)){spec.bottom=o.bawahan;spec.bottomD=mixHex(o.bawahan,'#000000',.2);}
  if(ok(o.sepatu))spec.boot=o.sepatu;
  if(ok(o.penutup)){spec.headC=o.penutup;spec.headD=mixHex(o.penutup,'#000000',.18);}
  if(ok(o.jenggot)){spec.beard=o.jenggot;if(!spec.beardStyle)spec.beardStyle='sedang';}
  if(['hair','peci','topi','sorban','hijab','niqab'].includes(o.kepala))spec.head=o.kepala;
  if(o.panjang===0||o.panjang===1||o.panjang===2||o.panjang==='0'||o.panjang==='1'||o.panjang==='2')spec.long=+o.panjang;
  if(o.tongkat===true)spec.prop='stick';else if(o.tongkat===false&&spec.prop==='stick')spec.prop=null;
  return spec;
};
/* gambar unggahan -> lembar sprite. Dua mode:
   - LEMBAR: 8 kolom x 6 baris dengan bingkai berbanding 18:26 (mis. 144x156, 288x312); baris/kolom sama seperti lembar bawaan.
   - GAMBAR TUNGGAL: gambar apa saja (PNG/WebP transparan), dipakai untuk semua pose. */
const imgCache={};
W.sprites.fromImage=function(url){
  return imgCache[url]||(imgCache[url]=new Promise((res,rej)=>{
    const im=new Image();im.crossOrigin='anonymous';
    im.onerror=()=>{delete imgCache[url];rej(new Error('gambar tidak bisa dimuat'));};
    im.onload=()=>{
      try{
        const w=im.naturalWidth,h=im.naturalHeight;
        if(!w||!h||w>4096||h>4096)throw new Error('ukuran gambar tidak valid');
        const sheetMode=w%8===0&&h%6===0&&Math.abs(((w/8)/(h/6))/(CW/CH)-1)<0.04&&w/8>=12;
        let cv,fw,fh,px,kind;
        if(sheetMode){
          cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0);
          fw=w/8;fh=h/6;px=PX*CW/fw;kind='human';
        }else{
          let sc=Math.min(1,104/h,104/w);fh=Math.max(8,Math.round(h*sc));fw=Math.max(8,Math.round(w*sc));
          cv=document.createElement('canvas');cv.width=fw*NF;cv.height=fh*NROW;
          const cx=cv.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
          for(let r=0;r<NROW;r++)for(let c=0;c<NF;c++)cx.drawImage(im,c*fw,r*fh,fw,fh);
          px=PX*CH/fh;kind='single';   /* tinggi dunia sama dengan karakter standar */
        }
        res(finish({cv,cols:NF,rows:NROW,fw,fh,px,kind}));
      }catch(e){delete imgCache[url];rej(e);}
    };
    im.src=url;
  }));
};
})();
