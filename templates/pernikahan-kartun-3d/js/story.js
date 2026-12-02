/* =====================================================================
   story.js — skenario: dialog NPC, quest, kartu undangan, buku tamu, RSVP
   Alur: Bab 1 Gerbang → Bab 2 Taman Kelinci → Bab 3 Halaman Walimah → Bab 4 Pelaminan
   ===================================================================== */
(function(){
'use strict';
const W=window.W,CFG=W.CFG,$=W.$,LS=W.LS;
const {clamp,rnd,pick,sleep}=W;

const state={metSalim:false,metDito:false,petSet:new Set(),pets:0,hasKey:false,gateOpen:false,
  metRina:false,hasanVisits:0,
  metRani:false,groom:false,bride:false,mc:false,finale:false,chapter:1,hallIntro:false};
const story=W.story={state,talk:{},act:{}};
const T=story.talk;
const say=(n,t)=>W.say(n.name,t,n.role);
const order=['gate','garden','yard','hall'];
/* ---------------------------------------------------- checkpoint (localStorage) */
const SAVE_KEY='uw_save_v1';
const saveSig=()=>[location.pathname.replace(/index\.html$/,''),CFG.pria.nama,CFG.wanita.nama,(CFG.acara.find(a=>a.utama)||CFG.acara[0]).tanggal].join('|');
function saveGame(){
  if(!W.started||!W.S||!W.S.id)return;
  const s={};Object.keys(state).forEach(k=>{if(k!=='petSet')s[k]=state[k];});
  LS.set(SAVE_KEY,JSON.stringify({v:1,sig:saveSig(),scene:W.S.id,state:s,t:Date.now()}));
}
function readSave(){
  try{const d=JSON.parse(LS.get(SAVE_KEY)||'null');
    if(!d||d.v!==1||d.sig!==saveSig()||!['gate','garden','yard','hall'].includes(d.scene)||!d.state||typeof d.state!=='object')return null;return d;}catch(e){return null;}
}
function applySave(d){
  Object.keys(state).forEach(k=>{if(k!=='petSet'&&k in d.state&&typeof d.state[k]===typeof state[k])state[k]=d.state[k];});
  state.petSet=new Set(Array.from({length:Math.max(0,state.pets|0)},()=>({})));
}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
story.reset=()=>{clearSave();location.reload();};
window.addEventListener('pagehide',saveGame);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
const chNames=['Gerbang Walimah','Taman Kelinci','Halaman Walimah','Pelaminan'];
let pending=null;
W.onScriptEnd=()=>{const p=pending;pending=null;if(p)setTimeout(p,60);};
const later=fn=>{pending=fn;};
const npcPos=n=>()=>({x:n.x,z:n.z,y:n.y,h:2.95*(n.scale||1)+0.35});

/* --------------------------------------------------------------- tujuan */
function refreshObjective(){
  const S=W.S;if(!S)return;const s=state;
  const items=[];if(s.hasKey&&!s.gateOpen)items.push('Kunci Gerbang');
  W.setItems(items.map(i=>'• '+i));
  let text='',sub='',tgt=null;
  if(S.id==='gate'){
    if(!s.metSalim){text='Bicara dengan Pak Salim di dekat gerbang';tgt=npcPos(S.salim);}
    else if(!s.hasKey){
      if(!s.metDito){text='Temui Dito di padang rumput (barat daya)';tgt=npcPos(S.dito);}
      else if(s.pets<2){text='Elus 2 kelinci di padang rumput';sub='Kelinci dielus: '+s.pets+'/2. Dekati pelan lalu tekan Aksi.';tgt=npcPos(S.dito);}
      else{text='Kembali ke Dito untuk mengambil kunci';tgt=npcPos(S.dito);}
    }else if(!s.gateOpen){text='Buka gerbang dengan kunci';tgt={x:0,z:-15.5,y:0,h:3.6};}
    else{text='Masuk lewat gerbang menuju taman';tgt={x:0,z:-23,y:0,h:3.2};}
  }else if(S.id==='garden'){
    if(!s.metRina){text='Temui Bu Rina di kios bunga';tgt=npcPos(S.rina);}
    else{text='Lanjut ke Halaman Walimah (utara)';tgt={x:0,z:-55,y:0,h:3.4};}
  }else if(S.id==='yard'){
    if(!s.metRani){text='Sapa Mbak Rani, penerima tamu';tgt=npcPos(S.rani);}
    else{text='Masuk ke tenda walimah (utara)';sub='Isi buku tamu atau konfirmasi kehadiran bila mau.';tgt={x:0,z:-24,y:0,h:3.6};}
  }else if(S.id==='hall'){
    if(!s.finale){const left=[];if(!s.groom)left.push(S.groom);if(!s.bride)left.push(S.bride);if(!s.mc)left.push(S.mc);
      const n=3-left.length;text='Sapa mempelai dan pembawa acara ('+n+'/3)';sub='Bicaralah dengan '+CFG.pria.panggilan+', '+CFG.wanita.panggilan+', dan Pak Anton.';tgt=left.length?npcPos(left[0]):null;}
    else{text='Perjalananmu selesai. Jelajahi pelaminan atau buka kartu undangan';tgt=null;}
  }
  W.setObjective(text,sub,tgt);
  saveGame();
}
story.refresh=refreshObjective;

/* ---------------------------------------------------------- BAB 1: gerbang */
T.salim=async function(n){
  const s=state;
  if(s.gateOpen){await say(n,'Silakan masuk, {tamu}. Semoga hari ini penuh berkah untukmu.');return;}
  if(s.hasKey){await say(n,'Kuncinya sudah di tanganmu, bagus! Dekati pintu gerbang, lalu tekan Aksi untuk membukanya.');return;}
  if(s.metSalim){await say(n,'Kuncinya dibawa Dito, anak saya. Biasanya ia bermain bersama kelinci di padang rumput, di sebelah barat daya sana.');return;}
  s.metSalim=true;refreshObjective();
  await say(n,"Assalamu'alaikum warahmatullahi wabarakatuh. Selamat datang, {tamu}!");
  await say(n,"Saya Pak Salim, penjaga gerbang. Hari ini seluruh desa bersuka cita: {pria} dan {wanita} akan melangsungkan walimatul 'urs.");
  const c=await W.choose(['Kapan dan di mana acaranya?','Bagaimana caranya masuk?']);
  if(c===0)await say(n,'{tanggal}, pukul {jam}, bertempat di {tempat}. {alamat}.');
  await say(n,'Gerbang ini hanya bisa dibuka dengan kuncinya, dan kunci itu dibawa anak saya, Dito, yang sedang bermain dengan kelinci di padang rumput.');
  await say(n,'Tolong temui Dito, ya. Setelah kuncinya ada di tanganmu, bukalah gerbang ini sendiri.');
};
T.dito=async function(n){
  const s=state;
  if(!s.metSalim){await say(n,'Eh, kakak siapa? Kalau mau lewat gerbang, bicara dulu dengan Ayahku di sana, ya!');return;}
  if(s.hasKey){await say(n,'Kakak sudah bawa kuncinya? Jangan sampai hilang, ya!');return;}
  if(!s.metDito){
    s.metDito=true;refreshObjective();
    await say(n,'Hehe, kakak cari kunci gerbang, ya? Ada di kantongku!');
    await say(n,'Tapi kelinci-kelinciku lagi malu-malu. Kalau kakak bisa mengelus dua kelinci, kuncinya boleh kakak bawa!');
    await say(n,'Dekati pelan-pelan, jangan berlari, lalu tekan tombol Aksi.');
    return;
  }
  if(s.pets<2){await say(n,'Baru '+s.pets+' kelinci yang kakak elus. Dua, ya, Kak! Mereka suka kalau didekati pelan-pelan.');return;}
  await say(n,'Yeay, kelincinya senang sekali! Ini kuncinya, Kak.');
  s.hasKey=true;W.sfx.done();W.toast('Kamu mendapat Kunci Gerbang',2.6);refreshObjective();
  await say(n,'Gerbangnya ada di dekat Ayah. Sampai ketemu di walimah, ya!');
};
T.wati=async function(n){
  if(state.gateOpen){await say(n,'Gerbangnya sudah terbuka! Ayo masuk, {tamu}.');return;}
  await say(n,"Assalamu'alaikum, {tamu}. Aku juga tamu undangan. Katanya kunci gerbang dibawa seorang anak kecil yang suka bermain dengan kelinci. Hihi, lucu ya.");
};
story.onPetRabbit=function(m){
  const s=state;
  if(!s.hasKey&&s.metDito){s.petSet.add(m);s.pets=s.petSet.size;if(s.pets>=2){W.sfx.chime();W.toast('Dua kelinci sudah dielus! Kembali ke Dito.',2.6);}else W.toast('Kelinci dielus: '+s.pets+'/2',1.8);refreshObjective();}
  else W.toast(pick(['Kelincinya senang!','Lembut sekali bulunya.','Kelincinya menggoyang telinga.']),1.5);
};
story.gateLabel=()=>state.gateOpen?'Gerbang terbuka':(state.hasKey?'Buka gerbang dengan kunci':'Gerbang (terkunci)');
story.act.gate=function(){
  const s=state;
  if(s.gateOpen){W.toast('Gerbang sudah terbuka. Silakan masuk.');return;}
  if(!s.hasKey){W.sfx.door();W.toast('Gerbang terkunci. Kuncinya dibawa Dito.',2.4);return;}
  s.gateOpen=true;W.S.gate.target=1;W.sfx.gateOpen();
  for(let i=0;i<14;i++)W.emit(2,rnd(-3,3),rnd(5,8),-18,rnd(-1,1),-rnd(.3,1),rnd(.3,1.6),rnd(3,5),0.4,pick(['#fbd5df','#ffffff','#f7b8c9']),{sw:0.8});
  W.sfx.chime();W.toast('Gerbang terbuka!',2.4);refreshObjective();
};

/* ---------------------------------------------------------- BAB 2: taman */
T.bayu=async function(n){
  const s=state;
  if(!s.metRina){await say(n,"Assalamu'alaikum! Hati-hati, kelinci-kelinci itu suka makan tulip saya. Tapi ya, memang lucu sih.");await say(n,'Kalau mau lanjut ke halaman walimah, temui dulu Bu Rina di kios bunga. Beliau ramah sekali.');return;}
  await say(n,'Taman ini selalu ramai kalau ada walimah. Ayo, jangan lupa lewat terowongan mawar di utara, indah sekali.');
};
T.rina=async function(n){
  const s=state;
  if(!s.metRina){
    s.metRina=true;refreshObjective();
    await say(n,"Alhamdulillah, ada yang datang! Aku Bu Rina, penjaga kios bunga. Semua bunga di taman ini dirangkai untuk hari bahagia {pria} dan {wanita}.");
    await say(n,'Silakan menikmati taman, ya. Jalan ke halaman walimah ada di utara, melewati terowongan mawar. Hati-hati, kelincinya suka usil!');
    return;
  }
  await say(n,'Jalan ke halaman walimah ada di utara, melewati terowongan mawar. Selamat menikmati taman, {tamu}!');
};
T.hasan=async function(n){
  const s=state;s.hasanVisits++;
  await say(n,s.hasanVisits===1?"Wa'alaikumussalam, Nak. Duduklah sebentar di saung tua ini. Mau dengar cerita?":'Mau dengar cerita yang mana, Nak?');
  for(;;){
    const c=await W.choose(['Ceritakan kisah kedua mempelai','Apa makna walimah?','Doa untuk pengantin','Terima kasih, Kek']);
    if(c===0){for(const l of CFG.kisah)await say(n,l);}
    else if(c===1){
      await say(n,"Walimah itu jamuan syukur atas pernikahan, Nak. Berbagi makanan dan doa bersama keluarga, tetangga, dan sahabat.");
      await say(n,'Rasulullah ﷺ bersabda kepada Abdurrahman bin Auf: "Adakanlah walimah, walaupun hanya dengan seekor kambing." (HR. Bukhari dan Muslim)');
    }else if(c===2){
      await say(n,'Doa yang diajarkan untuk mempelai:\nبَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ');
      await say(n,'"Semoga Allah memberkahimu, melimpahkan keberkahan atasmu, dan mempersatukan kalian berdua dalam kebaikan." Ucapkan itu nanti pada {pria} dan {wanita}.');
    }else{await say(n,'Sama-sama, Nak. Hati-hati di jalan, ya.');break;}
  }
};

/* ------------------------------------------------------ BAB 3: halaman */
function detailEvents(){return CFG.acara.map(a=>a.nama+': '+W.EV.fmtTgl(a)+', '+W.EV.fmtJam(a)+(a.tempat?' di '+a.tempat:'')).join('\n');}
T.rani=async function(n){
  const s=state;
  if(!s.metRani){
    s.metRani=true;refreshObjective();
    await say(n,"Assalamu'alaikum, {tamu}! Selamat datang di halaman walimah. Aku Rani, penerima tamu.");
    await say(n,'Terima kasih sudah menempuh perjalanan sejauh ini. {pria} dan {wanita} pasti senang sekali.');
  }else await say(n,'Ada yang bisa Rani bantu, {tamu}?');
  for(;;){
    const c=await W.choose(['Kapan dan di mana acaranya?','Tulis di buku tamu','Konfirmasi kehadiran','Aku mau masuk ke tenda']);
    if(c===0){await say(n,detailEvents());if(CFG.dresscode)await say(n,'Tema busana: '+CFG.dresscode);}
    else if(c===1){later(()=>story.act.guestbook());await say(n,'Silakan, buku tamunya di meja ini. Tulis doa dan ucapanmu, ya.');return;}
    else if(c===2){later(()=>story.act.rsvp());await say(n,'Baik, silakan isi konfirmasinya. Panitia akan menerimanya lewat WhatsApp.');return;}
    else{await say(n,'Silakan, tenda ada di utara. Pengantin sudah menunggu di pelaminan. Semoga berkah!');return;}
  }
};
T.siti=async function(n){
  await say(n,"Assalamu'alaikum! Aku Bu Siti dari seksi konsumsi. Hidangan hari ini sudah disiapkan dengan penuh cinta.");
  await say(n,'Menunya: '+CFG.hidangan.join(', ')+'. Silakan dinikmati setelah acara dibuka, ya.');
};
T.umar=async function(n){
  await say(n,"Barakallah, anak muda! Saya Haji Umar. Sudah lama saya kenal keluarga mempelai.");
  const c=await W.choose(['Kenapa ada kambing di halaman?','Apa pesan Bapak untuk mempelai?','Permisi, Pak Haji']);
  if(c===0){await say(n,'Hahaha, tenang, itu hanya penghuni halaman! Tapi sabda Nabi ﷺ memang begitu: "Adakanlah walimah, walaupun hanya dengan seekor kambing."');await say(n,'Intinya bukan kemewahan, melainkan syukur dan berbagi.');}
  else if(c===1){await say(n,'Pernikahan itu ibadah panjang. Saling menutupi kekurangan, saling mendoakan, dan jangan lupa tertawa bersama.');}
  else await say(n,'Silakan, silakan. Semoga acara ini berkah.');
};
T.dodi=async function(n){await say(n,'Saya sempat nyasar tadi, hehe. Untung ada gapura bunga yang cantik itu. Kalau capek, duduk saja di kursi dekat sini.');};
T.dimas=async function(n){
  if(!state.metRani){await say(n,"Assalamu'alaikum. Mohon temui Mbak Rani dulu di meja buku tamu, ya, baru masuk ke tenda.");return;}
  await say(n,'Silakan masuk ke tenda, {tamu}. Pengantin dan keluarga sudah menunggu di pelaminan.');
};
T.lia=async function(n){await say(n,'Kamu sudah coba berfoto di latar bunga itu? Tekan Aksi di dekatnya. Fotonya bisa diunduh, lho!');};
T.salsa=async function(n){await say(n,'Aku suka kelinci! Tapi di sini ada kambing juga. Kambingnya bilang mbee!');};
T.fikri=async function(n){await say(n,'Aku sudah makan es buah tiga kali. Jangan bilang Ibu, ya!');};
story.act.guestbook=function(){renderGuestbook();W.openModal('mGuest');};
story.act.rsvp=function(){W.openModal('mRsvp');};
story.act.photo=function(){
  if(W.scripting||W.busy)return;
  W.st.wave=1.4;W.sfx.flash();
  const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#fff;z-index:95;opacity:.9;pointer-events:none;transition:opacity .5s';document.body.appendChild(f);
  setTimeout(()=>{f.style.opacity=0;setTimeout(()=>f.remove(),600);},90);
  setTimeout(()=>{try{
    W.renderer.render(W.scene,W.camera);
    const src=W.canvas,c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d');x.drawImage(src,0,0);
    const bh=Math.round(c.height*0.09);x.fillStyle='rgba(36,26,46,.78)';x.fillRect(0,c.height-bh,c.width,bh);
    x.fillStyle='#e8cd82';x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(bh*0.42)+'px "Playfair Display",Georgia,serif';
    x.fillText("Walimatul 'Urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan,c.width/2,c.height-bh*0.62);
    x.fillStyle='#fff';x.font='500 '+Math.round(bh*0.26)+'px Poppins,sans-serif';x.fillText(W.guest+' · '+W.EV.fmtTgl(W.EV.main),c.width/2,c.height-bh*0.24);
    c.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='foto-walimah.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);},'image/png');
    W.toast('Cekrek! Foto tersimpan ke perangkatmu.',2.6);
  }catch(e){W.toast('Cekrek!',1.6);}},140);
};
story.denyExit=function(which){
  const now=performance.now();if(story._denyT&&now-story._denyT<2500)return;story._denyT=now;
  if(which==='garden'){W.toast('Sapa Bu Rina dulu di kios bunga sebelum melanjutkan.',2.8);W.pos.z+=3.2;}
  else{W.toast('Sapa Mbak Rani dulu di meja buku tamu sebelum masuk tenda.',2.8);W.pos.z+=3.2;}
  W.vel.set(0,0,0);
};

/* ----------------------------------------------------------- BAB 4: hall */
function checkFinale(){
  if(state.finale||!(state.groom&&state.bride&&state.mc))return;
  state.finale=true;refreshObjective();later(finale);
}
T.groom=async function(n){
  state.groom=true;refreshObjective();
  await say(n,"Assalamu'alaikum warahmatullahi wabarakatuh, {tamu}. Terima kasih sudah menempuh perjalanan sejauh ini.");
  await say(n,'Semoga hadirmu membawa keberkahan bagi kami berdua.');
  const c=await W.choose(['Barakallahu lakuma wa baraka alaikuma','Selamat ya, semoga bahagia']);
  await say(n,c===0?"Wa jazakumullahu khairan. Aamiin ya Rabbal 'alamin.":'Aamiin, terima kasih banyak atas doanya.');
  checkFinale();
};
T.bride=async function(n){
  state.bride=true;refreshObjective();
  await say(n,"Assalamu'alaikum warahmatullahi wabarakatuh. Jazakumullahu khairan, {tamu}, sudah berkenan hadir.");
  await say(n,'Mohon maaf bila sambutan kami sederhana. Semoga Allah membalas kebaikanmu.');
  checkFinale();
};
T.ortu=async function(n,sisi,peran){
  const who=sisi==='pria'?CFG.pria:CFG.wanita;
  const lines=peran==='ayah'
    ?['Alhamdulillah, terima kasih telah hadir, {tamu}. Kehadiran dan doamu sangat berarti bagi keluarga kami.','Hari ini kami melepas putra-putri kami menuju kehidupan baru. Mohon doanya.']
    :['MasyaAllah, terima kasih sudah datang, {tamu}. Silakan dinikmati hidangannya, ya.','Semoga keluarga kecil mereka kelak sakinah, mawaddah, wa rahmah.'];
  await say(n,lines[0]);await say(n,lines[1]);
  await say(n,who.ortu+'.');
};
T.mc=async function(n){
  state.mc=true;refreshObjective();
  await say(n,"Assalamu'alaikum, hadirin yang dimuliakan Allah. Saya Anton, pembawa acara walimah hari ini.");
  await say(n,'Susunan acara:\n'+CFG.rundown.map(r=>r[0]+'  '+r[1]).join('\n'));
  await say(n,'Silakan sapa kedua mempelai dan keluarga. Kami tunggu, {tamu}.');
  checkFinale();
};
T.foto=async function(n){
  await say(n,'Halo! Saya Rama, fotografer. Mau difoto di depan pelaminan?');
  const c=await W.choose(['Boleh, cekrek!','Lain kali saja']);
  if(c===0){later(()=>story.act.photo());await say(n,'Siap! Senyum, ya, satu... dua...');}
  else await say(n,'Baik, kalau berubah pikiran, panggil saja.');
};
T.hallGuest=async function(n,i){
  const L=[['Pelaminannya indah sekali, ya. Bunganya wangi sampai ke sini.'],['Aku suka sekali dekorasi lampunya. Cantik, lembut, dan tidak berlebihan.'],['Kamu juga lewat taman kelinci tadi? Aku tidak tega lewat tanpa mengelusnya.']];
  await say(n,L[i%L.length][0]);
};
async function finale(){
  await W.script(async()=>{
    const S=W.S,mc=S.mc;
    W.env.run=false;W.setHour(W.eventHour,true);
    W.sfx.chime();
    await say(mc,"Hadirin yang dimuliakan Allah, waktu telah menunjukkan pukul "+W.EV.main.mulai.replace(':','.')+". Dengan mengucap bismillah, walimatul 'urs {pria} dan {wanita} kami nyatakan dimulai!");
    W.confetti(W.pos.x,W.pos.y+3,W.pos.z,90);W.sfx.applause();
    await say(mc,'Simulasi perjalananmu telah sampai di sini, {tamu}. Hari yang sesungguhnya jatuh pada {tanggal}. Kami menunggu kehadiranmu!');
    later(()=>story.openCard(true));
  },S0());
}
const S0=()=>null;
/* skenario masuk tenda: jalan orang pertama menyusuri karpet, lalu Pak Anton menyambut (hanya sekali per perjalanan) */
async function hallIntro(){
  if(state.hallIntro)return;state.hallIntro=true;saveGame();
  const S=W.S,mc=S.mc,gx=0,gz=0.5;let skipped=false,bobT=null;
  const skipWalk=()=>{if(skipped)return;skipped=true;W.pos.set(gx,S.H(gx,gz),gz);const cm=W.cineMove;W.cineMove=null;cm&&cm.res&&cm.res();};
  W.cine={skip:skipWalk,onKey:e=>{if(e.code==='Escape'||e.code==='Space'||e.code==='Enter'){skipWalk();return true;}return false;}};
  document.body.classList.add('cine');
  W.fps=true;W.fpsPitch=-0.03;W.cam.fpK=1;W.sfx.chime();
  await sleep(1700);
  if(!skipped){
    bobT=setInterval(()=>{W.fpsBob=Math.sin(performance.now()/1000*9.5)*0.05;},16);
    const onPtr=()=>skipWalk();W.canvas.addEventListener('pointerdown',onPtr);
    await new Promise(res=>{W.cineMove={x:gx,z:gz,stop:0.35,speed:4.0,res};});
    W.canvas.removeEventListener('pointerdown',onPtr);clearInterval(bobT);W.fpsBob=0;
  }
  W.cine.onKey=null;W.cine.skip=null;
  await W.script(()=>T.mc(mc),mc);
  W.cine=null;document.body.classList.remove('cine');
  refreshObjective();
}

/* --------------------------------------------------------- kartu undangan */
function pad2(n){return String(n).padStart(2,'0');}
let cdTimer=null;
function cdHtml(){
  const ms=W.EV.date-Date.now();if(ms<=0)return '';
  const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);
  return '<div class="cd"><div><b>'+d+'</b><small>hari</small></div><div><b>'+pad2(h)+'</b><small>jam</small></div><div><b>'+pad2(m)+'</b><small>menit</small></div><div><b>'+pad2(s)+'</b><small>detik</small></div></div>';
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
  const ic=n=>'<i><svg viewBox="0 0 24 24">'+({cal:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',pin:'<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',map:'<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14"/>',check:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>',wa:'<path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8L4 20z"/><path d="M9 9.2c.2 2.6 2.7 5 5.3 5.4l1.2-1.3-1.9-1-.9.6c-.8-.4-1.6-1.2-2-2l.6-.9-1-1.9L9 9.2z"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'})[n]+'</svg></i>';
  const evs=CFG.acara.map(a=>'<div class="ev'+(a.utama?' main':'')+'"><h3>'+esc(a.nama)+'</h3>'
    +'<div class="evr">'+ic('cal')+'<span>'+esc(W.EV.fmtTgl(a))+'</span></div>'
    +'<div class="evr">'+ic('clock')+'<span>Pukul '+esc(W.EV.fmtJam(a))+'</span></div>'
    +'<div class="evr">'+ic('pin')+'<span><b>'+esc(a.tempat||CFG.acara[0].tempat)+'</b>'+(a.alamat?'<br>'+esc(a.alamat):'')+'</span></div></div>').join('');
  box.innerHTML='<div class="chd"><div class="chd-t"><small>Undangan Walimatul \'Urs</small><b>'+esc(CFG.pria.panggilan)+' &amp; '+esc(CFG.wanita.panggilan)+'</b></div><button class="cx" id="cardX" aria-label="Tutup">'+ic('x').replace(/<\/?i>/g,'')+'</button></div><div class="cb">'
    +'<div class="bis">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>'
    +'<p class="to">Kepada Yth. Bapak/Ibu/Saudara/i<b>'+esc(W.guest)+'</b></p>'
    +'<p style="text-align:center;font-size:12.5px;margin:8px 0 0">Dengan memohon rahmat dan ridha Allah ﷻ, kami mengundang Anda untuk hadir di walimatul \'urs</p>'
    +'<div class="nm">'+esc(CFG.pria.nama)+'<em>&amp;</em>'+esc(CFG.wanita.nama)+'</div>'
    +'<div class="par">'+esc(CFG.pria.ortu)+'<br>'+esc(CFG.wanita.ortu)+'</div>'
    +'<div id="cdBox">'+cdHtml()+'</div>'
    +evs
    +(CFG.dresscode?'<p style="text-align:center;font-size:12.5px">Tema busana: '+esc(CFG.dresscode)+'</p>':'')
    +'<div class="ar">وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً</div>'
    +'<div class="ayat">"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antara kamu rasa kasih dan sayang." (QS. Ar-Rum: 21)</div>'
    +'<div class="sep"></div>'
    +(CFG.mapsUrl?'<a class="act pri big" target="_blank" rel="noopener" href="'+esc(CFG.mapsUrl)+'">'+ic('map')+'Buka Peta Lokasi</a>':'')
    +'<button class="act gold big" id="cRsvp">'+ic('check')+'Konfirmasi Kehadiran</button>'
    +'<div class="cgrid"><button id="cIcs">'+ic('cal')+'<span>Kalender</span></button><button id="cWa">'+ic('wa')+'<span>WhatsApp</span></button><button id="cShare">'+ic('link')+'<span>Bagikan</span></button></div>'
    +(fromFinale?'<button class="act soft" id="cClose">Lanjut menjelajah pelaminan</button>':'<button class="act soft" id="cClose">Tutup</button>')
    +'<p style="text-align:center;font-size:11.5px;color:#85735a;margin-top:10px">Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.<br>Jazakumullahu khairan.</p></div>';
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
function maxChapter(){return clamp(parseInt(LS.get('uw_ch')||'1',10)||1,1,4);}
function setProgress(n){if(n>maxChapter())LS.set('uw_ch',String(n));}
function prep(n){
  const s=state;
  if(n>=2){s.metSalim=s.metDito=s.hasKey=s.gateOpen=true;s.pets=2;}
  if(n>=3){s.metRina=true;}
  if(n>=4){s.metRani=true;}
}
story.exit=async function(name){
  const map={gate:['garden',{x:0,z:54,yaw:0}],gardenBack:['gate',{x:0,z:-21,yaw:Math.PI}],garden:['yard',{x:0,z:36,yaw:0}],
    yardBack:['garden',{x:0,z:-51,yaw:Math.PI}],yard:['hall',{x:0,z:10,yaw:0}],hallBack:['yard',{x:0,z:-21,yaw:Math.PI}]};
  const m=map[name];if(!m)return;
  await W.loadScene(m[0],m[1]);
  if(m[0]==='hall')hallIntro();
};
story.jump=async function(n){
  W.closeModals();prep(n);
  const sp={gate:{x:0,z:24,yaw:0},garden:{x:0,z:54,yaw:0},yard:{x:0,z:36,yaw:0},hall:{x:0,z:10,yaw:0}}[order[n-1]];
  await W.loadScene(order[n-1],sp);
  if(order[n-1]==='hall')hallIntro();
};
W.openMenu=function(){
  const mx=maxChapter(),list=$('menuList');list.innerHTML='';
  order.forEach((id,i)=>{
    const b=document.createElement('button');const locked=i+1>mx;if(locked)b.className='lock';
    b.innerHTML='<b class="n">'+(i+1)+'</b><span>'+chNames[i]+'<small>'+(locked?'Terkunci. Selesaikan bab sebelumnya.':(W.S&&W.S.id===id?'Kamu di sini':'Pindah ke bab ini'))+'</small></span>';
    b.addEventListener('click',()=>{if(locked){W.toast('Selesaikan bab sebelumnya dulu',1.8);return;}if(W.S&&W.S.id===id){W.closeModals();return;}story.jump(i+1);});list.appendChild(b);
  });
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

/* ------------------------------------------------------- scene siap & intro */
W.onSceneReady=function(S,opts){
  setProgress(order.indexOf(S.id)+1);
  if(S.id==='gate'&&state.gateOpen){S.gate.target=1;S.gate.leaves.forEach(l=>{l.ang=l.sd*-1*1.45;l.vel=0;l.piv.rotation.y=l.ang;});}
  if(S.id==='hall'){W.env.run=!state.finale;if(state.finale)W.setHour(W.eventHour,true);}
  /* di tenda (pelaminan) kamera selalu orang pertama */
  W.fps=S.id==='hall';W.cam.fpK=W.fps?1:0;W.fpsBob=0;if(W.fps)W.fpsPitch=-0.03;
  refreshObjective();
};

/* ------------------------------------------------------- warna amplop pembuka */
/* config.js: tema:{amplop:'putih'}  (bawaan putih). Isi bisa nama preset di bawah ATAU kode warna sendiri, mis. '#cfe8ff'. */
const ENV_THEMES={
  putih:{body:'#eef1f5',side:'#f6f8fb',bottom:'#ffffff',flap:'#dde4ee',seal:'#d9544a',p1:'#ffffff',p2:'#dfe6f0',pt:'#3b2c48',pts:'none',s1:'#ffffff',s2:'#f0f3f7',ipb:'#d9544a',ipf:'#ffffff',isb:'#dfe6f0',isf:'#3b2c48'},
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
function readGuest(){try{const p=new URLSearchParams(location.search).get('to')||'';return p.replace(/[<>]/g,'').trim().slice(0,24);}catch(e){return '';}}
let selLook=clamp(parseInt(LS.get('uw_look')||'0',10)||0,0,W.PLAYER_LOOKS.length-1);
async function boot(){
  $('stNames').innerHTML=esc(CFG.pria.nama)+'<em>&amp;</em>'+esc(CFG.wanita.nama);
  $('stWhen').textContent=fmtWhen();
  $('guestName').value=readGuest()||LS.get('uw_name')||'';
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
     W.initAudio();env.classList.add('open');W.sfx.paper();burst();setTimeout(()=>W.sfx.chime(),750);
   });
   $('envWorld').addEventListener('click',()=>{stt.classList.add('go-sc');});
   $('envLetter').addEventListener('click',()=>{W.initAudio();if(gname)W.guest=gname.replace(/[<>]/g,'').slice(0,24);story.openCard(false);});
   $('backEnv').addEventListener('click',()=>{stt.classList.remove('go-sc');});
  }
  /* ada checkpoint tersimpan -> tawarkan lanjut */
  {const sv=readSave();
    if(sv&&(sv.scene!=='gate'||sv.state.metSalim)){
      resume=sv;const ci=order.indexOf(sv.scene);
      $('goBtn').textContent='Lanjutkan · Bab '+(ci+1)+' '+chNames[ci];
      const nb=$('newBtn');nb.style.display='block';
      nb.addEventListener('click',()=>{clearSave();resume=null;$('goBtn').textContent='Masuk ke Dunia Undangan';nb.style.display='none';});
    }}
  try{if(document.fonts&&document.fonts.load)await Promise.race([Promise.all([document.fonts.load('700 40px "Playfair Display"'),document.fonts.load('600 14px Poppins')]),W.sleep(1600)]);}catch(e){}
  W.startLoop();
  await W.loadScene('gate',null,{first:true,noCard:true});
  window.__ready=true;
}
let resume=null;
async function begin(){
  const nm=$('guestName').value.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24);
  if(!nm){$('guestName').focus();$('guestName').style.borderColor='#c0584a';return;}
  W.guest=nm;LS.set('uw_name',nm);W.initAudio();W.setLook(selLook);
  $('goBtn').disabled=true;
  sc.classList.add('hide');document.body.classList.add('playing');
  W.started=true;
  W.env.run=true;
  /* lanjutkan dari checkpoint: lewati sinematik pembuka */
  if(resume){
    applySave(resume);const id=resume.scene;
    if(id!=='gate'||state.metSalim){
      const sp={gate:{x:0,z:24,yaw:0},garden:{x:0,z:54,yaw:0},yard:{x:0,z:36,yaw:0},hall:{x:0,z:10,yaw:0}}[id];
      await W.loadScene(id,sp,{noCard:true});
      W.toast('Melanjutkan dari Bab '+(order.indexOf(id)+1)+' · '+chNames[order.indexOf(id)],3);
      if(id==='hall')hallIntro();
      $('goBtn').disabled=false;return;
    }
  }
  await W.loadScene('gate',{x:0,z:24,yaw:0},{noCard:true});
  await intro();
  $('goBtn').disabled=false;
}
/* sinematik pembuka: jalan FPS ke Pak Salim lalu berbincang */
async function intro(){
  const S=W.S,n=S.salim;
  let skipped=false,bobT=null;   /* dideklarasikan lebih awal: tombol lewati bisa ditekan sebelum jalan dimulai */
  W.cine={skip:()=>skipWalk(),onKey:e=>{if(e.code==='Escape'||e.code==='Space'||e.code==='Enter'){skipWalk();return true;}return false;}};
  document.body.classList.add('cine');
  W.chapterCard('Bab 1','Gerbang Walimah',"Perjalanan menuju walimatul 'urs "+CFG.pria.panggilan+' & '+CFG.wanita.panggilan);
  const start={x:0,z:22.5};W.pos.set(start.x,S.H(start.x,start.z),start.z);W.vel.set(0,0,0);
  const gx=n.x,gz=n.z+4.6,dx=gx-start.x,dz=gz-start.z,dl=Math.hypot(dx,dz);
  W.cam.yaw=W.cam.yawT=Math.atan2(-dx/dl,-dz/dl);W.st.faceX=dx/dl;W.st.faceZ=dz/dl;
  W.fps=true;W.fpsPitch=-0.03;W.cam.tx=W.pos.x;W.cam.tz=W.pos.z;
  await sleep(1700);
  bobT=setInterval(()=>{W.fpsBob=Math.sin(performance.now()/1000*9.5)*0.05;},16);
  function skipWalk(){if(skipped)return;skipped=true;W.pos.set(gx,S.H(gx,gz),gz);const cm=W.cineMove;W.cineMove=null;cm&&cm.res&&cm.res();}
  const onPtr=()=>skipWalk();W.canvas.addEventListener('pointerdown',onPtr);
  await new Promise(res=>{W.cineMove={x:gx,z:gz,stop:0.35,speed:4.4,res};});
  W.canvas.removeEventListener('pointerdown',onPtr);clearInterval(bobT);W.fpsBob=0;
  W.cam.yaw=W.cam.yawT=Math.atan2(0,-1)+0;
  /* hadap ke Pak Salim */
  {const ax=n.x-W.pos.x,az=n.z-W.pos.z,l=Math.hypot(ax,az)||1;W.cam.yaw=W.cam.yawT=Math.atan2(-ax/l,-az/l);}
  W.cine.onKey=null;W.cine.skip=null;
  await W.script(()=>T.salim(n),n);
  /* selesai: kembali ke kamera orang ketiga */
  W.fps=false;W.cine=null;document.body.classList.remove('cine');
  W.cam.tx=W.pos.x;W.cam.tz=W.pos.z;W.cam.pitchT=0.5;W.cam.yawT=W.cam.yaw;
  refreshObjective();
  W.toast(matchMedia('(pointer:coarse)').matches?'Geser kiri untuk jalan, geser kanan untuk kamera, tombol Aksi untuk bicara':'WASD untuk jalan, E untuk bicara, seret mouse untuk kamera',4.6);
}
boot();
})();
