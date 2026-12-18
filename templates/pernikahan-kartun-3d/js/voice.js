/* =====================================================================
   voice.js — obrolan suara antar-tamu (WebRTC), volume mengikuti jarak
   ---------------------------------------------------------------------
   Opsional dan BAWAAN MATI. Hanya aktif bila admin menyalakan "obrolan suara" untuk undangan ini
   (halaman admin > Undangan > Pengaturan room, atau saat membuat undangan dari template) dan room sedang aktif.

   - Suara mengalir langsung antar-peramban (WebRTC P2P, mesh audio saja); server.js hanya menjadi perantara sinyal.
   - Makin dekat karakter lain, makin keras suaranya; makin jauh makin pelan, hilang sama sekali di atas FAR meter,
     dan sunyi bila beda tempat (scene). Arah suara ikut kiri/kanan sesuai posisi karakter terhadap kamera.
   - Tombol mikrofon di pojok kanan atas (atau tombol V). Saat seseorang bicara, ikon mikrofon kecil muncul di atas kepalanya.
   - Butuh HTTPS (atau localhost) dan izin mikrofon. Tamu tetap bisa MENDENGAR walau mikrofonnya mati.

   Pengaturan opsional di config.js:
     multi: { ice: [ { urls: 'stun:stun.l.google.com:19302' },
                     { urls: 'turn:turn.domainmu.com:3478', username: '...', credential: '...' } ] }
   Tanpa server TURN, sebagian jaringan (mis. NAT ketat atau jaringan kantor) tidak bisa saling terhubung.
   ===================================================================== */
(function () {
  'use strict';
  const W = window.W, CFG = window.UNDANGAN || {};
  if (!W || !window.RTCPeerConnection || location.protocol === 'file:') return;
  const MC = CFG.multi || {};
  const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  let serverIce = null;   /* dari admin (Pengaturan > Server suara), dikirim server saat bergabung */
  const iceServers = () => (Array.isArray(MC.ice) && MC.ice.length ? MC.ice : (serverIce && serverIce.length ? serverIce : STUN));
  const SND = (MC.suara && typeof MC.suara === 'object') ? MC.suara : {};   /* config.js: multi: { suara: { dekat: 6, jauh: 70 } } */
  const NEAR = Number(SND.dekat) > 0 ? Number(SND.dekat) : 2.5, FAR = Number(SND.jauh) > NEAR ? Number(SND.jauh) : 30, MAX_PEERS = 12;    /* penuh sampai NEAR m; hilang di FAR m; maksimal sambungan suara */
  const SPEAK_ON = 0.03, HOLD_MS = 380;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let M = null, voiceOn = false, micAuto = false, autoTried = false, micOn = false, mic = null, micTrack = null, ctx = null, btn = null;
  let self = { an: null, src: null, buf: null, speaking: false, last: 0, ind: null };
  const peers = new Map();   /* id -> {id,pc,sender,init,queue,audio,src,an,gain,pan,buf,speaking,last,ind,lvl} */

  /* ------------------------------------------------------------ audio */
  function getCtx() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
    return ctx;
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => window.addEventListener(ev, () => { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { }); }, { passive: true }));

  /* ---------------------------------------------------- ikon bicara */
  let iconTex = null;
  function iconTexture() {
    if (iconTex) return iconTex;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,255,255,.97)'; x.strokeStyle = 'rgba(36,26,46,.92)'; x.lineWidth = 6;
    x.beginPath(); x.arc(64, 62, 52, 0, 6.2832); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(50, 108); x.lineTo(64, 122); x.lineTo(78, 108); x.fill();   /* ekor balon */
    x.save(); x.translate(64, 60); x.scale(0.62, 0.62); x.translate(-64, -58);   /* lingkaran tetap besar; mikrofon di dalamnya diperkecil */
    x.strokeStyle = '#141018'; x.fillStyle = '#141018'; x.lineWidth = 8; x.lineCap = 'round';
    x.beginPath(); x.roundRect ? x.roundRect(52, 28, 24, 44, 12) : x.rect(52, 28, 24, 44); x.fill();                 /* badan mikrofon */
    x.beginPath(); x.arc(64, 58, 21, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();                                    /* penyangga */
    x.beginPath(); x.moveTo(64, 80); x.lineTo(64, 92); x.moveTo(52, 92); x.lineTo(76, 92); x.stroke();               /* tiang + dasar */
    x.lineWidth = 5; x.beginPath(); x.arc(64, 50, 40, -0.42, 0.42); x.stroke(); x.beginPath(); x.arc(64, 50, 40, Math.PI - 0.42, Math.PI + 0.42); x.stroke(); x.restore();   /* gelombang suara kiri-kanan */
    iconTex = new THREE.CanvasTexture(c);
    return iconTex;
  }
  const THREE = W.THREE;
  function makeIndicator() {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(), depthTest: false, transparent: true, fog: false }));
    sp.scale.set(0.95, 0.95, 1); sp.renderOrder = 23; sp.visible = false; W.scene.add(sp); return sp;
  }
  function dropIndicator(o) { if (o.ind) { W.scene.remove(o.ind); o.ind.material.dispose(); o.ind = null; } }

  /* ----------------------------------------------------------- tombol */
  const ICON_ON = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/><path d="M3 3l18 18"/></svg>';
  function injectUI() {
    if (btn) return;
    const css = document.createElement('style');
    css.textContent = '#bMic{display:none}body.playing #bMic.avail{display:flex}#bMic.on{background:rgba(47,158,90,.88)}#bMic.on svg{animation:micPulse 1.6s ease-in-out infinite}@keyframes micPulse{50%{transform:scale(1.14)}}';
    document.head.appendChild(css);
    btn = document.createElement('button'); btn.className = 'ib'; btn.id = 'bMic'; btn.setAttribute('aria-label', 'Mikrofon (V)'); btn.setAttribute('aria-pressed', 'false'); btn.innerHTML = ICON_OFF;
    const tr = $('tr'), chat = $('bChat');
    if (tr) tr.insertBefore(btn, chat ? chat.nextSibling : tr.firstChild);
    btn.addEventListener('pointerdown', e => e.stopPropagation());
    btn.addEventListener('click', toggleMic);
    window.addEventListener('keydown', e => {
      if (e.code !== 'KeyV' || !voiceOn || !W.started || W.modalOpen || W.scripting || W.busy || W.cine) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      e.preventDefault(); toggleMic();
    });
  }
  function refreshBtn() {
    if (!btn) return;
    btn.classList.toggle('avail', voiceOn && M && M.joined());
    btn.classList.toggle('on', micOn); btn.setAttribute('aria-pressed', micOn ? 'true' : 'false');
    btn.innerHTML = micOn ? ICON_ON : ICON_OFF;
    btn.setAttribute('aria-label', micOn ? 'Matikan mikrofon (V)' : 'Nyalakan mikrofon (V)');
  }

  /* -------------------------------------------------------- mikrofon */
  async function micEnable() {
    if (micOn) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { W.toast('Obrolan suara butuh koneksi aman (HTTPS).', 3.2); return; }
    const c = getCtx(); if (!c) { W.toast('Peramban ini belum mendukung obrolan suara.', 3); return; }
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
    catch (e) { W.toast('Izin mikrofon ditolak. Aktifkan lewat pengaturan peramban untuk bicara.', 3.6); return; }
    if (!voiceOn) { mic.getTracks().forEach(t => t.stop()); mic = null; return; }
    micTrack = mic.getAudioTracks()[0]; micOn = true;
    micTrack.onended = () => micDisable(true);
    peers.forEach(p => { if (p.sender) p.sender.replaceTrack(micTrack).catch(() => { }); });
    self.src = c.createMediaStreamSource(mic); self.an = c.createAnalyser(); self.an.fftSize = 512; self.buf = new Uint8Array(self.an.fftSize); self.src.connect(self.an); startRelayCapture(c);
    refreshBtn(); W.toast('Mikrofon menyala. Makin dekat dengan tamu lain, suaramu makin keras.', 2.8);
  }
  function micDisable(silent) {
    if (!micOn && !mic) return;
    micOn = false;
    stopRelayCapture();
    peers.forEach(p => { if (p.sender) p.sender.replaceTrack(null).catch(() => { }); });
    if (mic) mic.getTracks().forEach(t => t.stop());
    mic = null; micTrack = null;
    try { self.src && self.src.disconnect(); } catch (e) { }
    self.src = self.an = null; self.speaking = false; dropIndicator(self);
    refreshBtn(); if (!silent) W.toast('Mikrofon dimatikan.', 1.6);
  }
  function toggleMic() { if (micOn) micDisable(); else micEnable(); }

  /* ------------------------------------------- audio cadangan lewat server
     Bila sambungan P2P dengan seorang tamu tidak tersambung (NAT ketat, tanpa TURN), suara tetap sampai lewat server:
     mikrofon diambil per 100 ms, diturunkan ke 16 kHz mono, dikodekan μ-law 8-bit, dikirim sebagai base64 lewat WebSocket
     (hanya saat sedang bicara, dan hanya ke tamu yang tidak tersambung P2P), lalu diputar dengan penyangga kecil. Volume dan arah tetap menurut jarak. */
  const RSR = 16000, RFR = 1600;
  function mulawEnc(x) {
    let v = Math.max(-1, Math.min(1, x)) * 32767 | 0; const sign = v < 0 ? 0x80 : 0; if (v < 0) v = -v;
    if (v > 32635) v = 32635; v += 132;
    let e = 7; for (let m = 0x4000; (v & m) === 0 && e > 0; e--, m >>= 1);
    return (~(sign | (e << 4) | ((v >> (e + 3)) & 0x0f))) & 0xff;
  }
  function mulawDec(u) { u = ~u & 0xff; const e = (u >> 4) & 7; let v = (((u & 0x0f) << 3) + 132) << e; v -= 132; return ((u & 0x80) ? -v : v) / 32768; }
  let proc = null, muteG = null, rsCarry = 0, rsBuf = [], prevChunk = null, gateOpen = false;
  const relays = new Map();   /* id -> {gain,pan,an,buf,next,last,vol,lvl} */
  function relayTargets() {
    if (!M || !M.players) return [];
    const out = []; M.players.forEach((_, id) => { if (id === M.me()) return; const p = peers.get(id); if (!(p && p.pc.connectionState === 'connected')) out.push(id); });
    return out.slice(0, 12);
  }
  function b64(u8) { let t = ''; for (let i = 0; i < u8.length; i++) t += String.fromCharCode(u8[i]); return btoa(t); }
  function relaySend(chunk, to) { const u = new Uint8Array(chunk.length); for (let i = 0; i < chunk.length; i++) u[i] = mulawEnc(chunk[i]); M.send({ t: 'va', to, d: b64(u) }); }
  function startRelayCapture(c) {
    if (proc || !c.createScriptProcessor || !self.src) return;
    try {
      proc = c.createScriptProcessor(2048, 1, 1); muteG = c.createGain(); muteG.gain.value = 0;
      self.src.connect(proc); proc.connect(muteG); muteG.connect(c.destination);
      const ratio = c.sampleRate / RSR; rsCarry = 0; rsBuf = []; prevChunk = null; gateOpen = false;
      proc.onaudioprocess = e => {
        const inp = e.inputBuffer.getChannelData(0); let pos = rsCarry;
        while (pos < inp.length - 1) { const i = Math.max(0, pos | 0), f = Math.max(0, pos - i); rsBuf.push(inp[i] * (1 - f) + inp[i + 1] * f); pos += ratio; }
        rsCarry = pos - inp.length;
        while (rsBuf.length >= RFR) {
          const chunk = rsBuf.splice(0, RFR);
          const now = performance.now(), gate = micOn && self.last > 0 && now - self.last < 500, to = gate && M && M.joined() ? relayTargets() : [];
          if (gate && to.length) { if (!gateOpen && prevChunk) relaySend(prevChunk, to); relaySend(chunk, to); gateOpen = true; }
          else { gateOpen = false; prevChunk = chunk; }
        }
      };
    } catch (e) { proc = null; }
  }
  function stopRelayCapture() {
    try { if (proc) { proc.onaudioprocess = null; proc.disconnect(); } if (muteG) muteG.disconnect(); } catch (e) { }
    proc = muteG = null; rsBuf = []; prevChunk = null; gateOpen = false;
  }
  function relayFor(id, c) {
    let rl = relays.get(id); if (rl) return rl;
    rl = { gain: c.createGain(), pan: c.createStereoPanner ? c.createStereoPanner() : null, an: c.createAnalyser(), next: 0, last: 0, vol: 0, lvl: 0 };
    rl.an.fftSize = 512; rl.buf = new Uint8Array(512); rl.gain.gain.value = 0; rl.gain.connect(rl.an);
    if (rl.pan) { rl.gain.connect(rl.pan); rl.pan.connect(c.destination); } else rl.gain.connect(c.destination);
    relays.set(id, rl); return rl;
  }
  function playRelay(from, d) {
    if (!voiceOn || typeof d !== 'string') return;
    const pr = peers.get(from); if (pr && pr.pc.connectionState === 'connected') return;   /* sudah ada suara P2P: jangan dobel */
    const c = getCtx(); if (!c) return;
    let bin; try { bin = atob(d); } catch (e) { return; }
    const n = bin.length; if (!n || n > 3200) return;
    const ab = c.createBuffer(1, n, RSR), ch = ab.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = mulawDec(bin.charCodeAt(i));
    const rl = relayFor(from, c), src = c.createBufferSource(); src.buffer = ab; src.connect(rl.gain);
    const t = c.currentTime; if (rl.next < t + 0.02 || rl.next > t + 1.2) rl.next = t + 0.16;
    src.start(rl.next); rl.next += ab.duration; rl.last = performance.now(); vox.set(from, rl.last);
  }
  function dropRelay(id) {
    const rl = relays.get(id); if (!rl) return; relays.delete(id);
    try { rl.gain.disconnect(); rl.pan && rl.pan.disconnect(); rl.an.disconnect(); } catch (e) { }
  }
  function closeRelays() { [...relays.keys()].forEach(dropRelay); }

  /* ----------------------------------------------------- sambungan P2P */
  const send = (to, d) => M && M.send({ t: 'rtc', to, d });
  function newPeer(id, init) {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    const p = { id, pc, t0: performance.now(), sender: null, init, queue: [], remoteSet: false, audio: null, src: null, an: null, gain: null, pan: null, buf: null, speaking: false, last: 0, ind: null };
    pc.onicecandidate = e => { if (e.candidate) send(id, { c: e.candidate }); };
    pc.ontrack = e => attachAudio(p, e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]));
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { if (peers.get(id) === p) closePeer(id); } };
    peers.set(id, p);
    return p;
  }
  function attachAudio(p, stream) {
    const c = getCtx(); if (!c || p.src) return;
    /* Chrome hanya mengalirkan aliran jarak jauh ke WebAudio bila aliran itu juga terpasang pada elemen media (dibisukan) */
    p.audio = new Audio(); p.audio.srcObject = stream; p.audio.muted = true; p.audio.play().catch(() => { });
    p.src = c.createMediaStreamSource(stream);
    p.an = c.createAnalyser(); p.an.fftSize = 512; p.buf = new Uint8Array(p.an.fftSize);
    p.gain = c.createGain(); p.gain.gain.value = 0;
    p.pan = c.createStereoPanner ? c.createStereoPanner() : null;
    p.src.connect(p.an); p.src.connect(p.gain);
    if (p.pan) { p.gain.connect(p.pan); p.pan.connect(c.destination); } else p.gain.connect(c.destination);
  }
  async function connectPeer(id) {   /* kita penawar (id kita lebih besar) */
    if (peers.has(id) || peers.size >= MAX_PEERS) return;
    const p = newPeer(id, true);
    try {
      const tr = p.pc.addTransceiver('audio', { direction: 'sendrecv' }); p.sender = tr.sender;
      if (micTrack) tr.sender.replaceTrack(micTrack).catch(() => { });
      await p.pc.setLocalDescription(await p.pc.createOffer());
      send(id, { s: { type: p.pc.localDescription.type, sdp: p.pc.localDescription.sdp } });
    } catch (e) { closePeer(id); }
  }
  async function onSignal(from, d) {
    if (!voiceOn) return;
    let p = peers.get(from);
    try {
      if (d.s) {
        if (d.s.type === 'offer') {
          if (p) closePeer(from);                               /* sambungan ulang dari tamu yang sama */
          if (peers.size >= MAX_PEERS) return;
          p = newPeer(from, false);
          await p.pc.setRemoteDescription(d.s); p.remoteSet = true;
          const tr = p.pc.getTransceivers()[0]; if (tr) { p.sender = tr.sender; tr.direction = 'sendrecv'; if (micTrack) tr.sender.replaceTrack(micTrack).catch(() => { }); }
          await p.pc.setLocalDescription(await p.pc.createAnswer());
          send(from, { s: { type: p.pc.localDescription.type, sdp: p.pc.localDescription.sdp } });
          p.queue.splice(0).forEach(c => p.pc.addIceCandidate(c).catch(() => { }));
        } else if (d.s.type === 'answer' && p && !p.remoteSet) {
          await p.pc.setRemoteDescription(d.s); p.remoteSet = true;
          p.queue.splice(0).forEach(c => p.pc.addIceCandidate(c).catch(() => { }));
        }
      } else if (d.c && p) {
        if (p.remoteSet) p.pc.addIceCandidate(d.c).catch(() => { }); else p.queue.push(d.c);
      }
    } catch (e) { if (p) closePeer(from); }
  }
  function closePeer(id) {
    const p = peers.get(id); if (!p) return;
    peers.delete(id);
    try { p.pc.onicecandidate = p.pc.ontrack = p.pc.onconnectionstatechange = null; p.pc.close(); } catch (e) { }
    try { p.src && p.src.disconnect(); p.gain && p.gain.disconnect(); p.pan && p.pan.disconnect(); p.an && p.an.disconnect(); } catch (e) { }
    if (p.audio) { p.audio.srcObject = null; p.audio = null; }
    dropIndicator(p);
  }
  function closeAll() { [...peers.keys()].forEach(closePeer); closeRelays(); }
  /* id lebih kecil = ditunggu menawar; id lebih besar = menawar (tidak pernah dua arah sekaligus). Dijalankan berkala: memulihkan sambungan yang gagal. */
  const fails = new Map();   /* id -> jumlah percobaan sambung yang gagal */
  let warned = false;
  function syncPeers() {
    if (!voiceOn || !M || !M.joined()) return;
    for (const id of [...peers.keys()]) if (!M.players.has(id)) closePeer(id);
    /* sambungan yang macet (tawaran hilang, jaringan menolak) dibuang dan dicoba lagi; tanpa ini ia diam selamanya di status "baru/menyambung" */
    const nowT = performance.now();
    for (const [id, p] of [...peers]) {
      const st = p.pc.connectionState;
      if (st === 'connected') { fails.delete(id); continue; }
      if (nowT - p.t0 > 10000) {
        const n = (fails.get(id) || 0) + 1; fails.set(id, n);
        closePeer(id);
        if (n >= 2 && !warned) { warned = true; W.toast('Suara belum tersambung dengan tamu lain. Jaringan kamu atau mereka membatasi sambungan langsung; pemilik undangan perlu menyiapkan server TURN (admin > Pengaturan).', 6); }
      }
    }
    for (const id of M.players.keys()) if (id < M.me() && !peers.has(id)) connectPeer(id);
  }
  setInterval(syncPeers, 3500);
  /* mikrofon langsung menyala (bila admin mengaktifkan): sekali, setelah tamu masuk ke dunia undangan dan sudah bergabung ke room */
  setInterval(() => {
    if (autoTried || !micAuto || !voiceOn || !M || !M.joined() || !W.started || W.busy || W.cine || W.scripting) return;
    autoTried = true; micEnable();
  }, 1000);

  function setVoice(on) {
    on = !!on;
    if (on === voiceOn) return;
    voiceOn = on;
    if (!on) { closeAll(); micDisable(true); W.toast('Obrolan suara dimatikan.', 2); }
    else { injectUI(); W.toast('Obrolan suara aktif: ketuk ikon mikrofon untuk bicara (tombol V).', 3.2); syncPeers(); }
    refreshBtn();
  }

  /* ------------------------------------------- volume menurut jarak, indikator */
  function level(an, buf) {
    an.getByteTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
    return Math.sqrt(s / buf.length);
  }
  function spatial(r, px, pz, right) {
    const dx = r.x - px, dz = r.z - pz, d = Math.hypot(dx, dz);
    const g = d <= NEAR ? 1 : d >= FAR ? 0 : Math.pow((FAR - d) / (FAR - NEAR), 2);   /* makin jauh makin pelan (kuadrat: terasa alami) */
    const pan = (right && d > 0.4) ? clamp((dx * right.x + dz * right.z) / d * Math.min(1, d / 4), -0.85, 0.85) : 0;
    return { g, pan };
  }
  let tickT = 0, voxSent = false, voxAt = 0;
  const inds = new Map();   /* id -> ikon bicara tamu lain */
  const vox = new Map();   /* id -> waktu terakhir (ms) tamu itu dilaporkan sedang bicara */
  function frame(now) {
    requestAnimationFrame(frame);
    if (!voiceOn || !M) return;
    const S = W.S, pulse = 1 + 0.09 * Math.sin(now / 1000 * 11);
    const doTick = now - tickT >= 80; if (doTick) tickT = now;
    const c = ctx, px = W.pos.x, pz = W.pos.z, right = W.camVec && W.camVec.right;
    if (doTick && self.an && micOn) {
      const l = level(self.an, self.buf); if (l > SPEAK_ON) self.last = now; self.speaking = now - self.last < HOLD_MS && self.last > 0;
    }
    /* beri tahu tamu lain lewat WebSocket (perubahan status + ulang tiap 1,2 dtk saat bicara) */
    if (doTick && M.joined()) {
      const on = !!(micOn && self.speaking);
      if (on !== voxSent || (on && now - voxAt > 1200)) { voxSent = on; voxAt = now; M.send({ t: 'vox', on }); }
    }
    /* ikon di atas kepala sendiri (disembunyikan saat kamera orang pertama) */
    {
      const show = micOn && self.speaking && S && W.cam.fpK < 0.5 && W.started;
      if (show && !self.ind) self.ind = makeIndicator();
      if (self.ind) { self.ind.visible = !!show; if (show) { self.ind.position.set(px, W.pos.y + 3.0, pz); self.ind.scale.set(0.95 * pulse, 0.95 * pulse, 1); } }
    }
    peers.forEach(p => {
      const r = M.remotes.get(p.id);
      const here = !!(S && r && r.sceneId === S.id && now - (r.seen || 0) < 3000);
      if (doTick && c && p.gain) {
        let g = 0, pan = 0;
        if (here) { const sp = spatial(r, px, pz, right); g = sp.g; pan = sp.pan; }
        p.gain.gain.setTargetAtTime(g, c.currentTime, 0.1);
        if (p.pan) p.pan.pan.setTargetAtTime(pan, c.currentTime, 0.1);
        p.vol = g;
        if (p.an) { const l = level(p.an, p.buf); if (l > SPEAK_ON) p.last = now; p.speaking = p.last > 0 && now - p.last < HOLD_MS; }
      }
    });
    /* volume dan arah suara cadangan (relay) menurut jarak, sama seperti suara P2P */
    if (doTick && c) relays.forEach((rl, id) => {
      const r = M.remotes.get(id), here = !!(S && r && r.sceneId === S.id && now - (r.seen || 0) < 3000);
      const sp = here ? spatial(r, px, pz, right) : { g: 0, pan: 0 };
      rl.gain.gain.setTargetAtTime(sp.g, c.currentTime, 0.1); if (rl.pan) rl.pan.pan.setTargetAtTime(sp.pan, c.currentTime, 0.1);
      rl.vol = sp.g; rl.lvl = level(rl.an, rl.buf);
      if (now - rl.last > 15000) dropRelay(id);
    });
    /* ikon "sedang bicara" di atas kepala tamu lain: dari analisis audio P2P ATAU laporan lewat WebSocket (vox), jadi tetap muncul bila sambungan suara belum tersambung */
    M.remotes.forEach((r, id) => {
      const p = peers.get(id), vx = vox.get(id);
      const here = !!(S && r && r.sceneId === S.id && now - (r.seen || 0) < 3000);
      const talking = (p && p.speaking) || (vx && now - vx < 2600);
      const show = here && talking && r.mesh && r.mesh.visible;
      let ind = inds.get(id);
      if (show && !ind) { ind = makeIndicator(); inds.set(id, ind); }
      if (ind) { ind.visible = !!show; if (show) { ind.position.set(r.x, r.y + 3.05, r.z); ind.scale.set(0.95 * pulse, 0.95 * pulse, 1); } }
    });
    for (const [id, ind] of [...inds]) if (!M.remotes.has(id)) { W.scene.remove(ind); ind.material.dispose(); inds.delete(id); }
  }

  /* --------------------------------------------------- pesan dari multi.js */
  function onMsg(m) {
    switch (m.t) {
      case 'welcome': closeAll(); serverIce = Array.isArray(m.ice) ? m.ice : null; warned = false; fails.clear(); vox.clear(); closeRelays(); micAuto = !!m.micAuto; voiceOn = !!m.voice; if (voiceOn) injectUI(); refreshBtn(); if (voiceOn) syncPeers(); else micDisable(true); break;
      case 'state': if (m.micAuto != null) micAuto = !!m.micAuto; if (m.voice != null) setVoice(m.voice); break;
      case 'va': playRelay(m.from, m.d); break;
      case 'leave': closePeer(m.id); dropRelay(m.id); vox.delete(m.id); fails.delete(m.id); break;
      case 'vox': if (m.on) vox.set(m.from, performance.now()); else vox.delete(m.from); break;
      case 'rtc': onSignal(m.from, m.d || {}); break;
      case 'closed': case 'kicked': case '_close': closeAll(); voiceOn = false; micDisable(true); refreshBtn(); break;
    }
  }
  const poll = setInterval(() => {
    if (!W.multi) return;
    clearInterval(poll); M = W.multi; M.on(onMsg); requestAnimationFrame(frame);
  }, 400);

  /* untuk pengujian/diagnosis */
  W.voice = { state: () => ({ voiceOn, micOn, ice: iceServers().length, inds: [...inds].filter(e => e[1].visible).map(e => e[0]), relays: [...relays].map(([id, rl]) => ({ id, ago: Math.round(performance.now() - rl.last), vol: +rl.vol.toFixed(2), lvl: +rl.lvl.toFixed(3) })), ctx: ctx ? ctx.state : 'none', micTrack: micTrack ? micTrack.readyState + (micTrack.muted ? '/muted' : '') : null, self: self.speaking, peers: [...peers.values()].map(p => ({ id: p.id, state: p.pc.connectionState, vol: +(p.vol || 0).toFixed(3), speaking: p.speaking })) }), toggleMic };
})();
