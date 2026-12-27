/* =====================================================================
   story.js — skenario satu scene: Grand Ballroom hotel bintang lima
   Alur: lobi hotel → lapor ke penerima tamu & pilih ruang (pria / wanita) → masuk lewat pintu ruangmu →
   sapa mempelai dan pembawa acara di sisimu → acara dibuka dan kartu undangan muncul.
   ===================================================================== */
(function(){
'use strict';
const W=window.W,CFG=W.CFG,$=W.$,LS=W.LS;
const {clamp,rnd,pick,sleep}=W;

const state={metSinta:false,side:null,entered:false,groom:false,bride:false,mc:false,finale:false,chapter:1};
const story=W.story={state,talk:{},act:{}};
const T=story.talk;
const say=(n,t)=>W.say(n.name,t,n.role);
/* ---- teks percakapan: config.js -> dialog[npc].baris[].teks (bisa diedit di admin); bila tidak ada, pakai bawaan dari dialog.js ---- */
const DLG_DEF={},DLG_CFG={};
(window.DIALOG_DEFAULT||[]).forEach(d=>{const m=DLG_DEF[d.id]={};d.baris.forEach(b=>{m[b.id]=b.teks;});});
if(CFG.dialog&&typeof CFG.dialog==='object')Object.keys(CFG.dialog).forEach(k=>{const d=CFG.dialog[k],m=DLG_CFG[k]={};if(d&&Array.isArray(d.baris))d.baris.forEach(b=>{if(b&&typeof b.id==='string'&&typeof b.teks==='string'&&b.teks.trim())m[b.id]=b.teks;});});
function L(npc,id,vars){
  let t=(DLG_CFG[npc]&&DLG_CFG[npc][id])||(DLG_DEF[npc]&&DLG_DEF[npc][id])||'';
  if(vars)t=t.replace(/\{(\w+)\}/g,(m,k)=>k in vars?String(vars[k]):m);
  return t;
}
const sayL=(n,npc,id,vars)=>say(n,L(npc,id,vars));
const hotelName=()=>(CFG.hotel&&CFG.hotel.nama)||((W.EV&&W.EV.main&&W.EV.main.tempat)||'The Royal Aurelia Hotel');
const hotelRoom=()=>(CFG.hotel&&CFG.hotel.ruang)||'Grand Ballroom';
/* sinematik (pembuka dan penutup): bawaan TIDAK bisa dilewati; admin boleh mengizinkannya (config.js -> sinematik.lewati) */
const canSkipCine=()=>!!(CFG.sinematik&&CFG.sinematik.lewati===true);
function cineLock(on){W.noSkip=!!on&&!canSkipCine();document.body.classList.toggle('noskip',W.noSkip);}
const HV=()=>({hotel:hotelName(),ruang:hotelRoom()});
const SIDE_NAME={pria:'Ruang Tamu Pria',wanita:'Ruang Tamu Wanita'};
const DOOR_WORD={pria:'kiri',wanita:'kanan'};
/* ---------------------------------------------------- checkpoint (localStorage) */
const SAVE_KEY='uw_save_hotel_v1';
const saveSig=()=>[location.pathname.replace(/index\.html$/,''),CFG.pria.nama,CFG.wanita.nama,(CFG.acara.find(a=>a.utama)||CFG.acara[0]).tanggal].join('|');
function saveGame(){
  if(!W.started||!W.S||!W.S.id)return;
  LS.set(SAVE_KEY,JSON.stringify({v:1,sig:saveSig(),scene:'ballroom',state:Object.assign({},state),t:Date.now()}));
}
function readSave(){
  try{const d=JSON.parse(LS.get(SAVE_KEY)||'null');
    if(!d||d.v!==1||d.sig!==saveSig()||d.scene!=='ballroom'||!d.state||typeof d.state!=='object')return null;return d;}catch(e){return null;}
}
function applySave(d){Object.keys(state).forEach(k=>{if(k in d.state&&typeof d.state[k]===typeof state[k])state[k]=d.state[k];if(k==='side'&&(d.state.side==='pria'||d.state.side==='wanita'))state.side=d.state.side;});}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
story.reset=()=>{clearSave();location.reload();};
window.addEventListener('pagehide',saveGame);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
let pending=null;
W.onScriptEnd=()=>{const p=pending;pending=null;if(p)setTimeout(p,60);};
const later=fn=>{pending=fn;};

/* --------------------------------------------------------------- tujuan
   Tidak ada misi di template ini: pill "Misi", penanda "!" di atas NPC, dan sasaran di peta kecil dihilangkan. Kemajuan tamu
   (sudah menyapa penerima tamu, ruang yang dipilih, sudah menyapa mempelai dan pembawa acara) tetap tercatat di `state`. */
function refreshObjective(){
  if(!W.S)return;
  W.setItems([]);W.setObjective('','',null);
  saveGame();
}
story.refresh=refreshObjective;

/* -------------------------------------------------------------- lobi hotel */
function detailEvents(){return CFG.acara.map(a=>a.nama+': '+W.EV.fmtTgl(a)+', '+W.EV.fmtJam(a)+(a.tempat?' di '+a.tempat:'')).join('\n');}
async function pilihRuang(n){
  await sayL(n,'sinta','tanyaRuang',HV());
  const c=await W.choose([L('sinta','pilPria'),L('sinta','pilWanita')]);
  state.side=c===0?'pria':'wanita';state.metSinta=true;
  W.sfx.chime();W.toast('Terdaftar: tamu '+(c===0?'pria':'wanita')+'. Pintu '+DOOR_WORD[state.side]+' sudah dibuka untukmu.',3.4);
  refreshObjective();
  await sayL(n,'sinta',c===0?'jawabPria':'jawabWanita',HV());
}
T.sinta=async function(n){
  const s=state;
  if(!s.metSinta){
    s.metSinta=true;refreshObjective();
    await sayL(n,'sinta','sapa1',HV());
    await sayL(n,'sinta','sapa2',HV());
    await pilihRuang(n);
  }else if(!s.side){await pilihRuang(n);}
  else await sayL(n,'sinta','ulang',HV());
  for(;;){
    const c=await W.choose([L('sinta','pil1'),L('sinta','pil2'),L('sinta','pil3'),L('sinta','pilRuang')]);
    if(c===0){await say(n,detailEvents());if(CFG.dresscode)await sayL(n,'sinta','busana',{dresscode:CFG.dresscode});}
    else if(c===1){later(()=>story.act.guestbook());await sayL(n,'sinta','buku');return;}
    else if(c===2){later(()=>story.act.rsvp());await sayL(n,'sinta','rsvp');return;}
    else{await pilihRuang(n);return;}
  }
};
T.bram=async function(n){
  if(!state.metSinta){await sayL(n,'bram','sapa1',HV());await sayL(n,'bram','sapa2',HV());return;}
  await sayL(n,'bram','ulang',HV());
};
T.rudi=async function(n){await sayL(n,'rudi','sapa1');await sayL(n,'rudi','sapa2');await sayL(n,'rudi','sapa3');};
T.umar=async function(n){
  await sayL(n,'umar','sapa');
  const c=await W.choose([L('umar','pil1'),L('umar','pil2'),L('umar','pil3')]);
  if(c===0){await sayL(n,'umar','jawab1a');await sayL(n,'umar','jawab1b');}
  else if(c===1)await sayL(n,'umar','jawab2');
  else await sayL(n,'umar','jawab3');
};
T.lia=async function(n){await sayL(n,'lia','sapa');};
T.usher=async function(n,side){
  const id=side==='pria'?'hendra':'nadia',s=state;
  if(!s.metSinta||!s.side){await sayL(n,id,'belum');return;}
  await sayL(n,id,s.side===side?'benar':'salah');
};
/* pintu ruang: tertutup (penghalang di scene.js) bagi yang bukan pemiliknya; di sini hanya pesan */
story.doorBump=function(side){
  if(state.side===side)return;
  const now=performance.now();if(story._bumpT&&now-story._bumpT<3200)return;story._bumpT=now;
  if(!state.side)W.toast('Lapor dulu ke '+(W.S&&W.S.sinta?W.S.sinta.name:'penerima tamu')+' dan pilih ruangmu.',3);
  else W.toast('Pintu '+DOOR_WORD[side]+' khusus tamu '+side+'. Ruangmu ada di pintu '+DOOR_WORD[state.side]+'.',3.2);
};

/* ---------------------------------------------------------- ruang tamu */
T.dodi=async function(n){await sayL(n,'dodi','sapa');};
T.wati=async function(n){await sayL(n,'wati','sapa');};
T.salsa=async function(n){await sayL(n,'salsa','sapa');};
T.fikri=async function(n){await sayL(n,'fikri','sapa');};
T.joko=async function(n){await sayL(n,'joko','sapa');await sayL(n,'joko','menu',{hidangan:CFG.hidangan.join(', ')});};
T.siti=async function(n){await sayL(n,'siti','sapa');await sayL(n,'siti','menu',{hidangan:CFG.hidangan.join(', ')});};
story.act.guestbook=function(){renderGuestbook();W.openModal('mGuest');};
story.act.rsvp=function(){W.openModal('mRsvp');};
/* foto: dirender ulang beresolusi lebih tinggi, diberi pita keterangan yang muat di lebar gambar (HP tegak maupun layar lebar), lalu
   ditampilkan di jendela pratinjau (Simpan / Bagikan / Foto lagi). Format JPEG supaya kecil; di iPhone tamu menekan lama gambar untuk menyimpan. */
let photoUrl=null,photoBlob=null;
story.act.photo=function(){
  if(W.scripting||W.busy||W.modalOpen)return;
  W.st.wave=1.4;W.sfx.flash();
  const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#fff;z-index:95;opacity:.9;pointer-events:none;transition:opacity .5s';document.body.appendChild(f);
  setTimeout(()=>{f.style.opacity=0;setTimeout(()=>f.remove(),600);},90);
  setTimeout(()=>{try{
    const R=W.renderer,old=R.getPixelRatio(),w0=innerWidth,h0=innerHeight;
    let pr=Math.min(2.5,Math.max(2,window.devicePixelRatio||1));while((w0*pr>3000||h0*pr>3000)&&pr>1)pr-=0.25;
    /* nama tamu di atas kepalanya sendiri (di permainan hanya NPC dan tamu lain yang berlabel) */
    const tag=W.makeLabel(W.guest||'Tamu',null);tag.position.set(W.pos.x,W.pos.y+2.45,W.pos.z);tag.visible=true;W.scene.add(tag);
    R.setPixelRatio(pr);R.setSize(w0,h0,false);R.render(W.scene,W.camera);
    W.scene.remove(tag);tag.material.map.dispose();tag.material.dispose();
    const src=W.canvas,c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');x.drawImage(src,0,0);
    R.setPixelRatio(old);R.setSize(w0,h0,false);   /* kembalikan resolusi permainan; bingkai berikutnya digambar ulang oleh loop */
    const bh=Math.round(Math.min(c.height*0.09,c.width*0.17));
    x.fillStyle='rgba(36,26,46,.78)';x.fillRect(0,c.height-bh,c.width,bh);
    x.textAlign='center';x.textBaseline='middle';
    const fit=(txt,w,fs0,wt,col,cy)=>{let fs=fs0;x.font=wt+' '+fs+'px '+W.FF;while(x.measureText(txt).width>c.width*0.9&&fs>9){fs--;x.font=wt+' '+fs+'px '+W.FF;}x.fillStyle=col;x.fillText(txt,c.width/2,cy);};
    fit("Walimatul 'Urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan,0,Math.round(bh*0.42),'700','#e8cd82',c.height-bh*0.62);
    fit(W.guest+' · '+W.EV.fmtTgl(W.EV.main),0,Math.round(bh*0.26),'500','#fff',c.height-bh*0.24);
    c.toBlob(b=>{if(!b){W.toast('Cekrek! Tapi foto gagal dibuat.',2.2);return;}
      if(photoUrl)URL.revokeObjectURL(photoUrl);photoBlob=b;photoUrl=URL.createObjectURL(b);
      $('phImg').src=photoUrl;
      $('phHint').style.display=/iP(hone|ad|od)/.test(navigator.userAgent)?'block':'none';
      W.openModal('mPhoto');
    },'image/jpeg',0.92);
  }catch(e){W.toast('Cekrek!',1.6);}},140);
};
$('phSave').addEventListener('click',async()=>{
  if(!photoBlob)return;
  const file=(typeof File==='function')?new File([photoBlob],'foto-walimah.jpg',{type:'image/jpeg'}):null;
  try{if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia('(pointer:coarse)').matches){await navigator.share({files:[file],title:'Foto walimah'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=photoUrl;a.download='foto-walimah.jpg';document.body.appendChild(a);a.click();a.remove();W.toast('Foto tersimpan ke perangkatmu.',2.2);
});
$('phAgain').addEventListener('click',()=>{W.closeModals();setTimeout(()=>story.act.photo(),350);});

/* ----------------------------------------------------------- pelaminan */
function checkFinale(){
  if(state.finale||!((state.side==='pria'?state.groom:state.bride)&&state.mc))return;
  state.finale=true;refreshObjective();later(()=>finale(state.side==='pria'?W.S.mcP:W.S.mcW));
}
T.groom=async function(n){
  if(state.side==='pria')state.groom=true;refreshObjective();
  await sayL(n,'groom','sapa1');
  await sayL(n,'groom','sapa2');
  const c=await W.choose([L('groom','pil1'),L('groom','pil2')]);
  await sayL(n,'groom',c===0?'jawab1':'jawab2');
  checkFinale();
};
T.bride=async function(n){
  if(state.side==='wanita')state.bride=true;refreshObjective();
  await sayL(n,'bride','sapa1');
  await sayL(n,'bride','sapa2');
  const c=await W.choose([L('bride','pil1'),L('bride','pil2')]);
  await sayL(n,'bride',c===0?'jawab1':'jawab2');
  checkFinale();
};
T.ortu=async function(n,sisi,peran){
  const who=sisi==='pria'?CFG.pria:CFG.wanita;
  const k=peran==='ayah'?'ayah':'ibu';
  await sayL(n,'ortu',k+'1');await sayL(n,'ortu',k+'2');
  await say(n,who.ortu+'.');
};
T.mc=async function(n,side){
  if(side===state.side)state.mc=true;refreshObjective();
  const v={sisi:side==='pria'?'pria':'wanita',mempelai:side==='pria'?CFG.pria.panggilan:CFG.wanita.panggilan};
  await sayL(n,'mc','sapa1',v);
  await sayL(n,'mc','jadwal',{rundown:CFG.rundown.map(r=>r[0]+'  '+r[1]).join('\n')});
  await sayL(n,'mc','sapa3',v);
  checkFinale();
};
T.foto=async function(n){
  await sayL(n,'foto','sapa');
  const c=await W.choose([L('foto','pil1'),L('foto','pil2')]);
  if(c===0){later(()=>story.act.photo());await sayL(n,'foto','jawab1');}
  else await sayL(n,'foto','jawab2');
};
async function finale(mc){
  cineLock(true);
  await W.script(async()=>{
    W.sfx.chime();
    await sayL(mc,'mc','finale1',{mulai:W.EV.main.mulai.replace(':','.')});
    W.confetti(W.pos.x,W.pos.y+3,W.pos.z,90);W.sfx.applause();
    await sayL(mc,'mc','finale2');
    later(()=>story.openCard(true));
  },null);
  cineLock(false);
}
/* skenario tiba di ballroom: papan nama ruang */
function enteredHall(){
  if(state.entered)return;state.entered=true;
  W.sfx.chime();W.chapterCard('',SIDE_NAME[state.side],state.side==='pria'?'Sisi kiri ballroom · pelaminan mempelai pria':'Sisi kanan ballroom · pelaminan mempelai wanita');
  refreshObjective();
}


/* --------------------------------------------------------- kartu undangan */
function pad2(n){return String(n).padStart(2,'0');}
let cdTimer=null;
function cdHtml(){
  const ms=W.EV.date-Date.now();if(ms<=0)return '';
  const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);
  return 'Menuju hari bahagia<br><b>'+d+'</b> hari <b>'+pad2(h)+'</b> jam <b>'+pad2(m)+'</b> menit <b>'+pad2(s)+'</b> detik';
}
function icsFor(ev){
  const f=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Undangan Walimah//ID','BEGIN:VEVENT','UID:'+ev.tanggal+ev.mulai.replace(':','')+'@undangan','DTSTAMP:'+f(new Date()),'DTSTART:'+f(W.EV.evDate(ev)),'DTEND:'+f(W.EV.evEnd(ev)),
    'SUMMARY:'+ev.nama+' '+CFG.pria.panggilan+' & '+CFG.wanita.panggilan,'LOCATION:'+((ev.tempat||'')+', '+(ev.alamat||'')).replace(/,/g,'\\,'),'DESCRIPTION:Undangan '+ev.nama+' '+CFG.pria.nama+' & '+CFG.wanita.nama,'BEGIN:VALARM','TRIGGER:-PT3H','ACTION:DISPLAY','DESCRIPTION:Pengingat acara','END:VALARM','END:VEVENT','END:VCALENDAR'];
  return lines.join('\r\n');
}
function downloadText(name,txt,type){const u=URL.createObjectURL(new Blob([txt],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);}
function shareLink(){return location.href.split('?')[0]+'?to='+encodeURIComponent('');}
story.openCard=function(fromFinale){
  const box=$('cardBox');
  const ev=a=>'<section class="ev"><h3>'+esc(a.nama)+'</h3><dl>'
    +'<div><dt>Hari</dt><dd>'+esc(W.EV.fmtTgl(a))+'</dd></div>'
    +'<div><dt>Waktu</dt><dd>'+esc(W.EV.fmtJam(a))+'</dd></div>'
    +'<div><dt>Tempat</dt><dd><b>'+esc(a.tempat||CFG.acara[0].tempat)+'</b>'+(a.alamat?'<br>'+esc(a.alamat):'')+'</dd></div></dl></section>';
  const cd=cdHtml();
  box.innerHTML='<div class="xw"><button class="cx" id="cardX" aria-label="Tutup"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><article class="sheet">'
    +'<div class="bis">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>'
    +'<p class="kick">Undangan Walimatul \'Urs</p>'
    +'<h1 class="nm">'+esc(CFG.pria.nama)+'<i>&amp;</i>'+esc(CFG.wanita.nama)+'</h1>'
    +'<p class="par">'+esc(CFG.pria.ortu)+'<br>'+esc(CFG.wanita.ortu)+'</p>'
    +'<div class="rule"></div>'
    +'<p class="to">Kepada Yth.<b>'+esc(W.guest)+'</b>Bapak/Ibu/Saudara/i</p>'
    +'<p class="lead">Assalamu\'alaikum warahmatullahi wabarakatuh.<br>Dengan memohon rahmat dan ridha Allah ﷻ, kami mengundang Anda untuk hadir di acara walimatul \'urs kami.</p>'
    +CFG.acara.map(ev).join('')
    +'<p class="cd" id="cdBox">'+cd+'</p>'
    +(CFG.dresscode?'<p class="dc">Tema busana: '+esc(CFG.dresscode)+'</p>':'')
    +'<p class="dc">Tempat duduk tamu pria dan tamu wanita dipisah di ruang berbeda.</p>'
    +'<div class="rule"></div>'
    +'<div class="ar">وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً</div>'
    +'<p class="ayat">"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antara kamu rasa kasih dan sayang." (QS. Ar-Rum: 21)</p>'
    +'<p class="thx">Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu. Jazakumullahu khairan.<b>'+esc(CFG.pria.panggilan)+' &amp; '+esc(CFG.wanita.panggilan)+'</b></p>'
    +'<div class="acts">'
    +(CFG.mapsUrl?'<a class="b fill" target="_blank" rel="noopener" href="'+esc(CFG.mapsUrl)+'">Buka Peta Lokasi</a>':'')
    +'<button class="b '+(CFG.mapsUrl?'line':'fill')+'" id="cRsvp">Konfirmasi Kehadiran</button>'
    +'<div class="links"><button id="cIcs">Kalender</button><button id="cWa">WhatsApp</button><button id="cShare">Bagikan</button></div>'
    +'<button class="quiet" id="cClose">'+(fromFinale?'Lanjut menjelajah ballroom':'Tutup')+'</button></div></article>';
  $('cardX').onclick=$('cClose').onclick=()=>W.closeModals();
  $('cRsvp').onclick=()=>W.openModal('mRsvp');
  $('cIcs').onclick=()=>{const ev=W.EV.main;downloadText('walimah-'+ev.tanggal+'.ics',icsFor(ev),'text/calendar');W.toast('File kalender diunduh',2);};
  $('cWa').onclick=()=>{const txt="Assalamu'alaikum. Kamu diundang ke walimatul 'urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan+' ('+W.EV.fmtTgl(W.EV.main)+'). Jelajahi dunia undangannya: '+location.href.split('?')[0];
    window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener');};
  $('cShare').onclick=async()=>{const url=location.href.split('?')[0],txt="Undangan walimatul 'urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan+' — '+W.EV.fmtTgl(W.EV.main)+'. Jelajahi dunia undangannya:';
    try{if(navigator.share){await navigator.share({title:'Undangan Walimah',text:txt,url});return;}}catch(e){}
    try{await navigator.clipboard.writeText(txt+' '+url);W.toast('Tautan undangan disalin',2);}catch(e){W.toast(url,4);}};
  W.openModal('mCard');
  clearInterval(cdTimer);cdTimer=setInterval(()=>{if(!W.modalOpen||W.modalOpen!=='mCard'){clearInterval(cdTimer);return;}const c=$('cdBox');if(c)c.innerHTML=cdHtml();},1000);
  if(fromFinale)setTimeout(()=>W.confetti(W.pos.x,W.pos.y+3,W.pos.z,40),400);
};
W.openCard=()=>story.openCard(false);
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}

/* -------------------------------------------------------------- buku tamu */
function loadGB(){try{return JSON.parse(LS.get('uw_gb')||'[]');}catch(e){return [];}}
function renderGuestbook(){
  $('gbName').value=$('gbName').value||W.guest;
  const l=loadGB();$('gbList').innerHTML=l.length?l.slice().reverse().map(e=>'<div><b>'+esc(e.n)+'</b><br>'+esc(e.m)+'</div>').join(''):'<div>Belum ada ucapan di perangkat ini. Jadilah yang pertama.</div>';
}
function waLink(text){return 'https://wa.me/'+String(CFG.whatsapp||'').replace(/\D/g,'')+'?text='+encodeURIComponent(text);}
let lastGB='';
$('gbSave').addEventListener('click',()=>{
  const n=$('gbName').value.trim().slice(0,24),m=$('gbMsg').value.trim().slice(0,240);
  if(!n||!m){W.toast('Isi nama dan ucapanmu dulu',1.8);return;}
  const l=loadGB();l.push({n,m,t:Date.now()});LS.set('uw_gb',JSON.stringify(l.slice(-40)));
  lastGB="Assalamu'alaikum. Ucapan untuk "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan+' dari '+n+': '+m;
  $('gbMsg').value='';renderGuestbook();$('gbShare').style.display=CFG.whatsapp?'block':'none';W.sfx.chime();W.toast('Ucapanmu tersimpan di buku tamu',2.2);
});
$('gbShare').addEventListener('click',()=>{if(lastGB)window.open(waLink(lastGB),'_blank','noopener');});

/* ------------------------------------------------------------------- RSVP */
let rsvVal='';
document.querySelectorAll('#rsvOpts button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('#rsvOpts button').forEach(x=>x.classList.remove('sel'));b.classList.add('sel');rsvVal=b.dataset.v;}));
function rsvText(){
  const pax=parseInt($('rsvPax').value,10);
  return "Assalamu'alaikum. Saya "+W.guest+' mengonfirmasi: '+(rsvVal||'Insya Allah hadir')+(pax>0?' (jumlah '+pax+' orang)':'')+" pada walimatul 'urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan+', '+W.EV.fmtTgl(W.EV.main)+'. Jazakumullahu khairan.';
}
$('rsvSend').addEventListener('click',()=>{if(!rsvVal){W.toast('Pilih salah satu konfirmasi dulu',1.8);return;}LS.set('uw_rsvp',rsvVal);window.open(waLink(rsvText()),'_blank','noopener');});
$('rsvCopy').addEventListener('click',async()=>{if(!rsvVal){W.toast('Pilih salah satu konfirmasi dulu',1.8);return;}try{await navigator.clipboard.writeText(rsvText());W.toast('Pesan disalin',1.8);}catch(e){W.toast(rsvText(),5);}});

/* -------------------------------------------------------------------- menu */
W.openMenu=function(){
  const list=$('menuList');list.innerHTML='';   /* tidak ada lompat bab: pemain berjalan sendiri dari satu tempat ke tempat berikutnya */
  const c=document.createElement('button');c.innerHTML='<b class="n">✉</b><span>Kartu Undangan<small>Tanggal, tempat, dan konfirmasi</small></span>';c.addEventListener('click',()=>story.openCard(false));list.appendChild(c);
  const r=document.createElement('button');r.innerHTML='<b class="n">↺</b><span>Mulai dari awal<small>Muat ulang perjalanan</small></span>';r.addEventListener('click',()=>story.reset());list.appendChild(r);
  {const v=W.volumes();$('volVoice').value=Math.round(v.voice*100);$('volSfx').value=Math.round(v.sfx*100);$('volNat').value=Math.round(v.nat*100);}
  $('optNature').value=W.audioOn().nature?'1':'0';$('optSfx').value=W.audioOn().sfx?'1':'0';$('optQ').value=W.quality();
  W.openModal('mMenu');
};
$('optNature').addEventListener('change',e=>{W.initAudio();W.setNature(e.target.value==='1');});
$('optSfx').addEventListener('change',e=>W.setSfx(e.target.value==='1'));
/* slider volume: geser = langsung terdengar; lepas = contoh suaranya */
[['volVoice','voice',()=>W.sfx.type(520)],['volSfx','sfx',()=>W.sfx.pop()],['volNat','nat',()=>W.sfx.bird()]].forEach(([id,k,demo])=>{
  const el=$(id);
  el.addEventListener('input',e=>{W.initAudio();W.setVolume(k,e.target.value/100);});
  el.addEventListener('change',()=>{W.initAudio();demo();});
});
$('optQ').addEventListener('change',e=>{W.applyQuality(e.target.value);W.toast('Kualitas diterapkan. Efek penuh pada scene berikutnya.',2.2);});


/* ------------------------------------------------------- scene siap */
W.onSceneReady=function(S,opts){
  W.env.run=false;W.fps=false;W.cam.fpK=0;W.fpsBob=0;
  S.ups.push(()=>{if(state.side&&!state.entered&&W.started&&!W.cine&&W.pos.z<12.4&&Math.abs(W.pos.x)>6&&(state.side==='pria')===(W.pos.x<0))enteredHall();});
  refreshObjective();
};

/* ------------------------------------------------------- warna amplop pembuka */
/* config.js: tema:{amplop:'putih'}  (bawaan putih). Isi bisa nama preset di bawah ATAU kode warna sendiri, mis. '#cfe8ff'. */
const ENV_THEMES={
  putih:{body:'#eef1f5',side:'#f6f8fb',bottom:'#ffffff',flap:'#dde4ee',seal:'#d9544a',p1:'#ffffff',p2:'#dfe6f0',pt:'#3b2c48',pts:'none',s1:'#ffffff',s2:'#f0f3f7',ipb:'#f4f6fa',ipf:'#3b2c48',isb:'#dfe6f0',isf:'#3b2c48'},
  biru:{body:'#bfe0f5',side:'#d3ecfb',bottom:'#e6f5fe',flap:'#8ec9ee',seal:'#3d82c4',p1:'#86c6ef',p2:'#4aa3dd',pt:'#ffffff',pts:'0 2px 0 rgba(59,44,72,.55)',s1:'#f0f9ff',s2:'#cfe9fa',ipb:'#ffffff',ipf:'#3d82c4',isb:'#6fb8e8',isf:'#ffffff'},
  pink:{body:'#f4b9c8',side:'#f9cdd8',bottom:'#fbdde5',flap:'#f08aa6',seal:'#d9544a',p1:'#f7a1b8',p2:'#ee7f9c',pt:'#ffffff',pts:'0 2px 0 rgba(59,44,72,.55)',s1:'#fff0f4',s2:'#f9d3de',ipb:'#ffffff',ipf:'#e8688a',isb:'#f08aa6',isf:'#ffffff'},
  hijau:{body:'#bcd6bf',side:'#cfe3d1',bottom:'#e0eee1',flap:'#8fb894',seal:'#4f7355',p1:'#9cc7a1',p2:'#6fa676',pt:'#ffffff',pts:'0 2px 0 rgba(59,44,72,.55)',s1:'#f0f8f1',s2:'#d3e6d5',ipb:'#ffffff',ipf:'#4f7355',isb:'#6fa676',isf:'#ffffff'},
  krem:{body:'#f1dfb4',side:'#f6e8c6',bottom:'#faf0d8',flap:'#e2bf62',seal:'#b88a2c',p1:'#e8cd82',p2:'#c9a24b',pt:'#2d2008',pts:'none',s1:'#fffaf0',s2:'#f3e4bd',ipb:'#ffffff',ipf:'#8a6718',isb:'#c9a24b',isf:'#ffffff'},
  lavender:{body:'#d8c9ee',side:'#e5daf5',bottom:'#efe8fa',flap:'#b9a2e0',seal:'#7a5bb5',p1:'#c5b0ea',p2:'#a48ad6',pt:'#ffffff',pts:'0 2px 0 rgba(59,44,72,.55)',s1:'#f6f1fd',s2:'#e1d5f5',ipb:'#ffffff',ipf:'#7a5bb5',isb:'#a48ad6',isf:'#ffffff'}
};
const ENV_ALIAS={white:'putih',putih:'putih',biru:'biru','biru-muda':'biru','biru muda':'biru',blue:'biru',pink:'pink',merah:'pink',hijau:'hijau',sage:'hijau',green:'hijau',krem:'krem',emas:'krem',gold:'krem',lavender:'lavender',ungu:'lavender'};
function hexRgb(h){h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16));}
function mixHex(a,b,t){const A=hexRgb(a),B=hexRgb(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function deriveEnvTheme(base){   /* palet otomatis dari satu warna */
  const [r,g,b]=hexRgb(base),lum=(0.299*r+0.587*g+0.114*b)/255,dark=lum<0.62;
  return {body:mixHex(base,'#ffffff',.35),side:mixHex(base,'#ffffff',.55),bottom:mixHex(base,'#ffffff',.72),flap:base,seal:mixHex(base,'#000000',.3),
    p1:mixHex(base,'#ffffff',.2),p2:base,pt:dark?'#ffffff':'#3b2c48',pts:dark?'0 2px 0 rgba(59,44,72,.55)':'none',
    s1:mixHex(base,'#ffffff',.88),s2:mixHex(base,'#ffffff',.6),ipb:'#ffffff',ipf:mixHex(base,'#000000',.3),isb:base,isf:dark?'#ffffff':'#3b2c48'};
}
function applyEnvTheme(env){
  const raw=String((CFG.tema&&CFG.tema.amplop)||'putih').trim().toLowerCase();
  const T=ENV_THEMES[ENV_ALIAS[raw]||'']||(/^#[0-9a-f]{6}$/.test(raw)?deriveEnvTheme(raw):ENV_THEMES.putih);
  Object.keys(T).forEach(k=>env.style.setProperty('--e-'+k,T[k]));
}

/* ------------------------------------------------------- layar awal & boot */
const sc=$('start');
function fmtWhen(){return W.EV.fmtTgl(W.EV.main)+' · '+W.EV.fmtJam(W.EV.main);}
function readGuest(){try{const p=new URLSearchParams(location.search).get('to')||'';return p.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40);}catch(e){return '';}}
let selLook=clamp(parseInt(LS.get('uw_look')||'0',10)||0,0,W.PLAYER_LOOKS.length-1);
async function boot(){
  window.__ld(35,'Menyiapkan dunia…');
  $('bootNames').innerHTML=esc(CFG.pria.panggilan)+' &amp; '+esc(CFG.wanita.panggilan);
  $('stNames').innerHTML=esc(CFG.pria.nama)+'<em>&amp;</em>'+esc(CFG.wanita.nama);
  document.title='Undangan '+CFG.pria.panggilan+' & '+CFG.wanita.panggilan;{const md=document.querySelector('meta[name=description]');if(md)md.content='Undangan walimatul \'urs '+CFG.pria.panggilan+' & '+CFG.wanita.panggilan+': dunia 2.5D yang bisa dijelajahi.';}   /* judul tab dan pratinjau tautan ikut nama mempelai */
  $('stWhen').textContent=fmtWhen();
  $('guestName').value=readGuest()||LS.get('uw_name')||'';
  /* nama dari tautan kiriman (?to=Nama): sudah terisi, tamu tidak perlu mengetik apa pun */
  if(readGuest()){const n=$('guestName');n.readOnly=true;n.tabIndex=-1;n.classList.add('locked');}
  $('lowQ').checked=W.quality()==='lo';
  $('lowQ').addEventListener('change',e=>W.applyQuality(e.target.checked?'lo':'hi'));
  if(!matchMedia('(pointer:coarse)').matches)document.body.classList.add('fine');
  /* pilihan penampilan */
  const box=$('avs');
  W.PLAYER_LOOKS.forEach((lk,i)=>{
    const sh=W.sprites.human(lk);const b=document.createElement('button');b.className='av'+(i===selLook?' sel':'');
    const cv=document.createElement('canvas');cv.width=W.SPR.CW;cv.height=W.SPR.CH;cv.getContext('2d').drawImage(sh.cv,0,W.SPR.CH,W.SPR.CW,W.SPR.CH,0,0,W.SPR.CW,W.SPR.CH);
    const sp=document.createElement('span');sp.textContent=lk.name;b.appendChild(cv);b.appendChild(sp);
    b.addEventListener('click',()=>{selLook=i;LS.set('uw_look',String(i));box.querySelectorAll('.av').forEach((x,j)=>x.classList.toggle('sel',j===i));});box.appendChild(b);
  });
  W.setLook(selLook);
  {const sel=box.querySelector('.av.sel');if(sel)box.scrollTop=Math.max(0,sel.offsetTop-box.offsetTop-8);}
  $('guestName').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')$('goBtn').click();});
  $('guestName').addEventListener('keyup',e=>e.stopPropagation());
  $('goBtn').addEventListener('click',begin);
  /* ---- amplop pembuka: ketuk -> surat terbuka -> 'Jelajahi Dunia' atau 'Langsung Buka Surat' ---- */
  {const stt=$('start'),env=$('env'),gname=readGuest()||LS.get('uw_name')||'';
   applyEnvTheme(env);
   $('evNames').textContent=CFG.pria.panggilan+' & '+CFG.wanita.panggilan;
   $('evDate').textContent=W.EV.fmtTgl(W.EV.main);
   $('evTo').textContent=gname?'Kepada Yth. '+gname:'Kepada Yth. Bapak/Ibu/Saudara/i';
   const burst=()=>{const r=$('envBtn').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*0.35;
     for(let i=0;i<10;i++){const h=document.createElement('span');h.className='ev-heart';h.textContent=i%3===0?'\u2726':'\u2764';const a=Math.PI*2*i/10+Math.random()*0.5,d=70+Math.random()*60;
       h.style.left=cx+'px';h.style.top=cy+'px';h.style.setProperty('--dx',Math.cos(a)*d+'px');h.style.setProperty('--dy',(Math.sin(a)*d-30)+'px');h.style.setProperty('--r',(Math.random()*80-40)+'deg');h.style.animationDelay=(i*0.02)+'s';
       document.body.appendChild(h);setTimeout(()=>h.remove(),1500);}};
   $('envBtn').addEventListener('click',()=>{
     if(env.classList.contains('open'))return;
     W.initAudio();W.enterFs&&W.enterFs();env.classList.add('open');W.sfx.paper();burst();setTimeout(()=>W.sfx.chime(),750);
   });
   $('envWorld').addEventListener('click',()=>{stt.classList.add('go-sc');});
   $('envLetter').addEventListener('click',()=>{W.initAudio();if(gname)W.guest=gname.replace(/[<>]/g,'').slice(0,40);story.openCard(false);});
   $('backEnv').addEventListener('click',()=>{stt.classList.remove('go-sc');});
  }
  /* ada checkpoint tersimpan -> tawarkan lanjut */
  {const sv=readSave();
    if(sv&&sv.state.metSinta){
      resume=sv;
      const nb=$('newBtn');nb.style.display='block';
      nb.addEventListener('click',()=>{clearSave();resume=null;nb.style.display='none';});
    }}
  window.__ld(55,'Memuat huruf…');
  try{if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(['400 16px','500 16px','600 16px','700 40px','italic 700 40px'].map(f=>document.fonts.load(f+' "'+W.FONT+'"'))),W.sleep(1600)]);}catch(e){}
  window.__ld(70,'Membangun pemandangan…');
  W.startLoop();
  try{await W.loadScene('ballroom',null,{first:true,noCard:true});}
  finally{
    window.__ld(100,'Siap');
    /* tunggu beberapa frame supaya latar 3D benar-benar sudah tergambar sebelum layar loading dibuka */
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    window.__bootDone();
  }
  window.__ready=true;
}

/* ------------------------------------------------------------ begin & intro */
let resume=null;
async function begin(){
  const nm=$('guestName').value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,40);
  if(!nm){$('guestName').focus();$('guestName').style.borderColor='#c0584a';return;}
  W.guest=nm;LS.set('uw_name',nm);W.initAudio();W.setLook(selLook);
  $('goBtn').disabled=true;
  sc.classList.add('hide');document.body.classList.add('playing');
  W.started=true;
  W.env.run=false;
  /* lanjutkan dari checkpoint: lewati sinematik pembuka */
  if(resume){
    applySave(resume);
    const at=state.entered?(state.side==='pria'?{x:-14,z:10,yaw:0}:{x:14,z:10,yaw:0}):{x:0,z:36.5,yaw:0};
    await W.loadScene('ballroom',at,{noCard:true});
    W.toast('Melanjutkan perjalananmu',3);
    refreshObjective();
    $('goBtn').disabled=false;return;
  }
  await W.loadScene('ballroom',{x:0,z:40.6,yaw:0},{noCard:true});
  await intro();
  $('goBtn').disabled=false;
}
/* sinematik pembuka: jalan orang pertama melewati gapura bunga & air mancur menuju meja penerima tamu */
async function intro(){
  const S=W.S,n=S.sinta;
  let skipped=false,bobT=null;
  const gx=0,gz=19.6;
  const skipOK=canSkipCine();cineLock(true);
  W.cine={skip:skipOK?()=>skipWalk():null,onKey:e=>{if(e.code==='Escape'||e.code==='Space'||e.code==='Enter'){if(skipOK)skipWalk();return true;}return false;}};
  document.body.classList.add('cine');
  W.chapterCard('',hotelName(),"Walimatul 'Urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan);
  const start={x:0,z:40.6};W.pos.set(start.x,S.H(start.x,start.z),start.z);W.vel.set(0,0,0);
  W.cam.yaw=W.cam.yawT=0;W.st.faceX=0;W.st.faceZ=-1;
  W.fps=true;W.fpsPitch=0.04;W.cam.tx=W.pos.x;W.cam.tz=W.pos.z;
  await sleep(2000);
  bobT=setInterval(()=>{W.fpsBob=Math.sin(performance.now()/1000*9.5)*0.05;},16);
  function skipWalk(){if(skipped)return;skipped=true;W.pos.set(gx,S.H(gx,gz),gz);const cm=W.cineMove;W.cineMove=null;cm&&cm.res&&cm.res();}
  const onPtr=()=>{if(skipOK)skipWalk();};W.canvas.addEventListener('pointerdown',onPtr);
  const way=[[0,34.8],[7.4,29.5],[7.4,21.2],[gx,gz]];
  for(const p of way){
    if(skipped)break;
    const dx=p[0]-W.pos.x,dz=p[1]-W.pos.z,l=Math.hypot(dx,dz)||1;W.cam.yawT=Math.atan2(-dx/l,-dz/l);
    await new Promise(res=>{W.cineMove={x:p[0],z:p[1],stop:0.5,speed:4.6,res};});
  }
  W.canvas.removeEventListener('pointerdown',onPtr);clearInterval(bobT);W.fpsBob=0;
  {const ax=n.x-W.pos.x,az=n.z-W.pos.z,l=Math.hypot(ax,az)||1;W.cam.yaw=W.cam.yawT=Math.atan2(-ax/l,-az/l);}
  W.cine.onKey=null;W.cine.skip=null;
  await W.script(()=>T.sinta(n),n);
  cineLock(false);
  W.fps=false;W.cine=null;document.body.classList.remove('cine');
  W.cam.tx=W.pos.x;W.cam.tz=W.pos.z;W.cam.pitchT=0.42;W.cam.yawT=W.cam.yaw;
  refreshObjective();
  W.toast(matchMedia('(pointer:coarse)').matches?'Geser kiri untuk jalan, geser kanan untuk kamera, tombol Aksi untuk bicara':'WASD untuk jalan, E untuk bicara, seret mouse untuk kamera',4.6);
}
boot();
})();
