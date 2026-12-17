/* =====================================================================
   multi.js — room tamu: bertemu dan ngobrol di dunia undangan
   ---------------------------------------------------------------------
   Opsional. Aktif hanya bila undangan dibuka lewat server.js (alamat
   /undangan/<slug>/ atau /templates/<id>/) dan admin mengaktifkan room.
   Di hosting statis (tanpa server) modul ini diam dan tidak mengubah apa pun.

   Pengaturan opsional di config.js:
     multi: { enabled: false }                 // matikan fitur ini
     multi: { slug: 'nama', server: 'https://undangan.domain.com' }
   ===================================================================== */
(function () {
  'use strict';
  const W = window.W;
  const CFG = window.UNDANGAN || {};
  const MC = CFG.multi || {};
  if (!W || MC.enabled === false || location.protocol === 'file:') return;

  /* ---- alamat undangan di server ---- */
  function findSlug() {
    if (MC.slug) return String(MC.slug).toLowerCase();
    let m = location.pathname.match(/\/undangan\/([a-z0-9][a-z0-9-]*)\//i);
    if (m) return m[1].toLowerCase();
    m = location.pathname.match(/\/templates\/([a-z0-9][a-z0-9-]*)\//i);
    if (m) return 'demo-' + m[1].toLowerCase();
    return '';
  }
  const SLUG = findSlug();
  if (!SLUG) return;
  const BASE = String(MC.server || '').replace(/\/+$/, '');
  const WS_URL = (BASE ? BASE.replace(/^http/, 'ws') : (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host) + '/ws';

  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  let ws = null, me = 0, room = null, chatOn = true, chatMax = 140, joined = false, stopped = false, retry = 0, reconnectT = 0;
  let wantRoom = '';
  try { wantRoom = (new URLSearchParams(location.search).get('room') || '').replace(/[^a-f0-9]/g, '').slice(0, 6); } catch (e) { }
  const players = new Map();     // id -> {id,name,look,scene}
  const seatOf = new Map();      // id tamu -> kursi yang ia duduki
  function occSet(id, key) {
    const old = seatOf.get(id); if (old) { const o = W.seatOcc.get(old); if (o && o.id === id) W.seatOcc.delete(old); seatOf.delete(id); }
    if (key) { seatOf.set(id, key); const pl = players.get(id); W.seatOcc.set(key, { id, name: pl ? pl.name : '' }); }
  }
  function clearSeats() { seatOf.clear(); W.seatOcc.clear(); }
  const remotes = new Map();     // id -> avatar di dunia
  const log = [];                // riwayat chat (untuk panel)
  let unread = 0, posT = 0, lastSent = { x: 1e9, y: 0, z: 0, fx: 0, fz: 0, mv: 0, s: '' }, sentAt = 0, nearT = 0;
  const MAX_VISIBLE = 30;

  /* ================================================================ UI */
  function injectUI() {
    const css = el('style');
    css.textContent =
      '#roomPill{font-size:12px;color:#f2e6c9;display:none;border-left:3px solid var(--sage,#7a9a7e);margin-top:-3px}'   /* rapatkan ke pil Misi di atasnya (jarak 6px jadi 3px) */ +
      '#roomPill.wait{border-left-color:var(--gold,#c9a24b);color:var(--gold2,#e8cd82)}' +
      'body.playing #roomPill.on{display:block}' +
      '#bChat{position:relative}' +
      '#bChat .dot{position:absolute;right:-3px;top:-3px;min-width:16px;height:16px;border-radius:8px;background:#d9544a;color:#fff;font:700 10px/16px var(--ui,sans-serif);text-align:center;padding:0 4px;display:none}' +
      '#chatFeed{position:fixed;left:max(10px,var(--sal));bottom:calc(max(18px,var(--sab)) + 96px);z-index:3;display:none;flex-direction:column;gap:4px;max-width:min(78vw,340px);pointer-events:none}' +
      'body.playing #chatFeed{display:flex}body.uihide #chatFeed{display:none!important}' +
      '#chatFeed div{background:rgba(36,26,46,.66);color:#fff;border-radius:12px;padding:5px 10px;font-size:12.5px;line-height:1.4;word-break:break-word;animation:cfin .25s ease;transition:opacity .6s}' +
      '#chatFeed div b{color:var(--gold2,#e8cd82);margin-right:5px}#chatFeed div.sys{background:transparent;color:#e9ddc0;font-size:11.5px;padding:2px 4px;text-shadow:0 1px 3px #000}' +
      '#chatFeed div.out{opacity:0}@keyframes cfin{from{opacity:0;transform:translateY(6px)}}' +
      '#chatLog{height:min(34vh,260px);overflow:auto;background:rgba(255,255,255,.6);border-radius:12px;padding:8px 10px;margin:8px 0;-webkit-overflow-scrolling:touch}' +
      '#chatLog div{font-size:13px;line-height:1.45;margin:3px 0;color:#2b2233;word-break:break-word}#chatLog div b{color:#3b2c48;margin-right:5px}' +
      '#chatLog div.sys{color:#85735a;font-size:11.5px;text-align:center}#chatLog div.me b{color:#4f7355}' +
      '#chatForm{display:flex;gap:8px;align-items:center}#chatForm .fld{margin:0;flex:1}#chatForm .act{width:auto;margin:0;padding:11px 18px}' +
      '#chatNote{font-size:12.5px;text-align:center;margin:6px 0 0;color:#8a6b22;display:none}' +
      '#chatWho,#chatRooms{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}' +
      '#chatWho span{background:rgba(122,154,126,.22);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600;color:#2f4a35}' +
      '#chatRooms button{border:1.5px solid rgba(201,162,75,.6);background:#fff;border-radius:11px;padding:7px 11px;font:600 12.5px var(--ui,sans-serif);color:#2b2233}' +
      '#chatRooms button.cur{background:rgba(122,154,126,.25);border-color:#4f7355}#chatRooms button:disabled{opacity:.45}' +
      '#mChat h4{margin:10px 0 0;font:700 12px var(--ui,sans-serif);color:#8a6b22;letter-spacing:.5px;text-transform:uppercase}';
    document.head.appendChild(css);

    const pill = el('div', 'pill'); pill.id = 'roomPill';
    const tl = $('tl'); if (tl) tl.appendChild(pill);

    const b = el('button', 'ib'); b.id = 'bChat'; b.setAttribute('aria-label', 'Ruang tamu');
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span class="dot"></span>';
    const tr = $('tr'); if (tr) tr.insertBefore(b, tr.firstChild);
    b.addEventListener('click', openChat);

    const feed = el('div'); feed.id = 'chatFeed'; document.body.appendChild(feed);

    const m = el('div', 'modal'); m.id = 'mChat';
    m.innerHTML =
      '<div class="mcard"><button class="mx" id="chatX" aria-label="Tutup">×</button>' +
      '<h2>Ruang Tamu</h2><p id="chatSub" style="text-align:center;margin-top:0"></p>' +
      '<div id="chatLog"></div>' +
      '<form id="chatForm" autocomplete="off"><input class="fld" id="chatIn" placeholder="Tulis pesan…"><button class="act gold" type="submit">Kirim</button></form>' +
      '<p id="chatNote"></p>' +
      '<button class="act soft" id="chatWave" type="button">👋 Lambaikan tangan</button>' +
      '<h4>Tamu di ruang ini</h4><div id="chatWho"></div>' +
      '<h4>Pindah ruang</h4><div id="chatRooms"></div>' +
      '<button class="act soft" id="chatCopy" type="button">Salin tautan ruang ini</button></div>';
    document.body.appendChild(m);

    $('chatX').addEventListener('click', () => W.closeModals());
    $('chatForm').addEventListener('submit', e => { e.preventDefault(); sendChat(); });
    const inp = $('chatIn');
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') W.closeModals(); });
    inp.addEventListener('keyup', e => e.stopPropagation());
    $('chatWave').addEventListener('click', () => { send({ t: 'wave' }); W.st.wave = 1.6; });
    $('chatCopy').addEventListener('click', copyRoomLink);
    window.addEventListener('keydown', e => {
      if (e.code !== 'KeyT' || !joined || !W.started || W.modalOpen || W.scripting || W.busy || W.cine) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      e.preventDefault(); openChat();
    });
  }

  function refreshUI() {
    const pill = $('roomPill'); if (!pill) return;
    if (!room || !joined) { pill.className = 'pill'; pill.textContent = ''; }
    else if (room.active) { pill.className = 'pill on'; pill.textContent = 'Ruang Tamu · ' + room.name + ' · ' + room.n + '/' + room.max; }
    else { pill.className = 'pill on wait'; pill.textContent = 'Menunggu tamu lain · ' + room.n + '/' + room.min; }
    const sub = $('chatSub'), inp = $('chatIn'), note = $('chatNote');
    if (!sub) return;
    if (!room || !joined) { sub.textContent = 'Menyambung ke ruang tamu…'; inp.disabled = true; return; }
    sub.textContent = room.name + ' · ' + room.n + ' dari maksimal ' + room.max + ' tamu';
    const canChat = chatOn && room.active;
    inp.disabled = !canChat;
    inp.maxLength = chatMax;
    inp.placeholder = !chatOn ? 'Chat dimatikan' : room.active ? 'Tulis pesan…' : 'Menunggu tamu lain (' + room.n + '/' + room.min + ')…';
    $('chatForm').querySelector('button').disabled = !canChat;
    note.style.display = (!chatOn || !room.active) ? 'block' : 'none';
    note.textContent = !chatOn ? 'Obrolan dimatikan untuk undangan ini. Kamu tetap bisa melihat tamu lain.' : 'Ruang aktif setelah ' + room.min + ' tamu hadir. Saat ini baru ' + room.n + '.';
    const who = $('chatWho'); who.textContent = '';
    who.appendChild(el('span', '', W.guest + ' (kamu)'));
    players.forEach(p => who.appendChild(el('span', '', p.name)));
  }

  function addLog(m) {
    log.push(m); if (log.length > 80) log.shift();
    const box = $('chatLog'); if (!box) return;
    const d = el('div', m.sys ? 'sys' : (m.id === me ? 'me' : ''));
    if (m.sys) d.textContent = m.m; else { d.appendChild(el('b', '', m.name)); d.appendChild(document.createTextNode(m.m)); }
    const atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 30;
    box.appendChild(d);
    while (box.children.length > 80) box.removeChild(box.firstChild);
    if (atEnd || m.id === me) box.scrollTop = box.scrollHeight;
  }
  function addFeed(m) {
    const feed = $('chatFeed'); if (!feed) return;
    const d = el('div', m.sys ? 'sys' : '');
    if (m.sys) d.textContent = m.m; else { d.appendChild(el('b', '', m.name)); d.appendChild(document.createTextNode(m.m)); }
    feed.appendChild(d);
    while (feed.children.length > 4) feed.removeChild(feed.firstChild);
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 650); }, m.sys ? 5000 : 9000);
  }
  function bump() {
    const dot = document.querySelector('#bChat .dot'); if (!dot) return;
    dot.style.display = unread > 0 ? 'block' : 'none'; dot.textContent = unread > 9 ? '9+' : unread;
  }

  function openChat() {
    if (!W.started) return;
    unread = 0; bump();
    refreshUI(); loadRooms();
    W.openModal('mChat');
    const box = $('chatLog'); box.scrollTop = box.scrollHeight;
    if (matchMedia('(pointer:fine)').matches && !$('chatIn').disabled) setTimeout(() => $('chatIn').focus(), 30);
  }
  function loadRooms() {
    fetch(BASE + '/api/rooms/' + SLUG, { cache: 'no-store' }).then(r => r.json()).then(j => {
      const box = $('chatRooms'); if (!box || !j || !j.ok) return;
      box.textContent = '';
      j.rooms.forEach(r => {
        const b = el('button', r.id === (room && room.id) ? 'cur' : '', r.name + ' · ' + r.n + '/' + r.max);
        b.disabled = r.id === (room && room.id) || r.full;
        b.addEventListener('click', () => { wantRoom = r.id; send({ t: 'join', inv: SLUG, room: r.id, name: W.guest, look: W.lookIdx || 0, scene: sceneId() }); W.closeModals(); });
        box.appendChild(b);
      });
    }).catch(() => { });
  }
  function copyRoomLink() {
    if (!room) return;
    const url = location.origin + location.pathname + '?room=' + room.id;
    const done = () => W.toast('Tautan ruang disalin. Bagikan ke teman agar bertemu di sini.', 2.6);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => W.toast(url, 5));
    else W.toast(url, 5);
  }
  function sendChat() {
    const inp = $('chatIn'), t = inp.value.trim();
    if (!t || inp.disabled) return;
    send({ t: 'chat', m: t }); inp.value = '';
    faceSameGender(null, 5);
  }

  /* ---- mengobrol = menghadap tamu lain yang SEGENDER (laki-laki ke laki-laki, perempuan ke perempuan) ---- */
  const FACE_RANGE = 14;
  const genderOfId = id => { const p = players.get(id); return W.lookGender ? W.lookGender(p ? p.look : 0) : 'm'; };
  const myGender = () => (W.lookGender ? W.lookGender(W.lookIdx || 0) : 'm');
  function sameGenderNear(id) {      /* id kosong = yang terdekat; kalau tidak, hanya id itu bila memenuhi syarat */
    const S = W.S, g = myGender(), nowT = performance.now(); let best = null, bd = FACE_RANGE;
    remotes.forEach(r => {
      if (id != null && r.id !== id) return;
      if (!S || r.sceneId !== S.id || nowT - (r.seen || 0) > 3000 || genderOfId(r.id) !== g) return;
      const d = Math.hypot(r.x - W.pos.x, r.z - W.pos.z); if (d < bd) { bd = d; best = r; }
    });
    return best;
  }
  function faceSameGender(id, secs) {
    if (W.seat || W.fps || W.cine || W.scripting) return;
    const r = sameGenderNear(id); if (!r) return;
    if (Math.hypot(W.vel.x, W.vel.z) > 0.7) return;           /* sedang berjalan: arah jalan didahulukan */
    W.faceHold = { who: r, t: secs || 4 };
  }

  /* ========================================================== jaringan */
  const sceneId = () => (W.S && W.S.id) || 'x';
  function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

  function connect() {
    clearTimeout(reconnectT);
    if (stopped) return;
    try { ws = new WebSocket(WS_URL); } catch (e) { return; }
    const sock = ws;
    sock.onopen = () => { retry = 0; send({ t: 'join', inv: SLUG, room: wantRoom, name: W.guest, look: W.lookIdx || 0, scene: sceneId() }); };
    sock.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } handle(m); };
    sock.onclose = () => {
      if (sock !== ws) return;
      joined = false; clearRemotes(); players.clear(); clearSeats(); refreshUI(); emit({ t: '_close' });
      if (!stopped) reconnectT = setTimeout(connect, Math.min(15000, 1000 * Math.pow(2, retry++)));
    };
    sock.onerror = () => { };
  }

  /* tanpa room: berhenti menyambung, sembunyikan tombol ruang tamu, dunia tetap bisa dijelajahi sendirian */
  function goSolo(msg) {
    stopped = true; joined = false; room = null; wantRoom = ''; clearTimeout(reconnectT);
    clearRemotes(); players.clear(); clearSeats(); refreshUI();
    const b = $('bChat'); if (b) b.style.display = 'none';
    const f = $('chatFeed'); if (f) f.textContent = '';
    if (msg) W.toast(msg, 3.6);
    if (ws) { try { ws.close(); } catch (e) { } }
  }

  /* pendengar pesan server untuk modul lain (voice.js) */
  const listeners = [];
  function emit(m) { for (const f of listeners) { try { f(m); } catch (e) { } } }
  function handle(m) { handle0(m); emit(m); }
  function handle0(m) {
    switch (m.t) {
      case 'welcome':
        me = m.you; room = m.room; chatOn = !!m.chat; chatMax = m.chatMax || 140; joined = true; wantRoom = m.room.id;
        clearRemotes(); players.clear(); clearSeats();
        (m.players || []).forEach(p => players.set(p.id, p));
        (m.seats || []).forEach(a => occSet(a[1], a[0]));
        const box = $('chatLog'); if (box) box.textContent = ''; log.length = 0;
        (m.history || []).forEach(addLog);
        refreshUI();
        break;
      case 'join': players.set(m.p.id, m.p); if (m.p.id !== me) W.sfx.join(); refreshUI(); break;
      case 'leave': occSet(m.id, ''); players.delete(m.id); dropRemote(m.id); refreshUI(); break;
      case 'seat': occSet(m.id, m.seat || ''); break;
      case 'sitno':
        if (m.by) occSet(m.by, m.seat);
        if (W.seat && W.seat.id === m.seat) W.stand('Kursi itu baru saja diduduki tamu lain');
        break;
      case 'state': {
        const was = room && room.active;
        room = Object.assign(room || {}, { id: m.id, name: m.name, n: m.n, min: m.min, max: m.max, active: m.active, full: m.full });
        chatOn = !!m.chat;
        if (was !== undefined && was !== m.active) W.toast(m.active ? 'Ruang aktif! Tamu lain sekarang terlihat.' : 'Menunggu tamu lain…', 2.4);
        refreshUI();
        break;
      }
      case 'snap': onSnap(m); break;
      case 'chat': {
        addLog(m); addFeed(m);
        if (!m.sys) {
          const r = remotes.get(m.id); if (r) showBubble(r, m.m);
          if (m.id !== me && W.modalOpen !== 'mChat') { unread++; bump(); }
          if (m.id !== me) W.sfx.ping();
          if (m.id !== me) faceSameGender(m.id, 4);   /* yang menyapa segender: ikut menoleh ke dia */
        }
        break;
      }
      case 'wave': { const r = remotes.get(m.id); if (r) r.wave = 1.8; break; }
      case 'err':
        /* Room penuh (atau tidak ditemukan): coba satu kali room mana pun yang masih ada tempat; kalau semuanya penuh, JANGAN pakai room:
           kamu bermain sendiri (tidak terhubung ke tamu lain) dan tidak mencoba menyambung lagi. */
        if (m.code === 'full' || (m.code === 'notfound' && wantRoom)) {
          if (wantRoom) { wantRoom = ''; send({ t: 'join', inv: SLUG, room: '', name: W.guest, look: W.lookIdx || 0, scene: sceneId() }); }
          else goSolo(m.code === 'full' ? 'Semua ruang tamu penuh, jadi kamu menjelajah sendiri.' : '');
        }
        else if (m.code === 'disabled' || m.code === 'notfound') goSolo('');
        else W.toast(m.m, 2.4);
        break;
      case 'kicked': stopped = true; W.toast(m.m || 'Kamu dikeluarkan dari ruang.', 3.5); if (ws) ws.close(); break;
      case 'closed': W.toast(m.m || 'Ruang ditutup.', 3); joined = false; wantRoom = ''; clearRemotes(); players.clear(); clearSeats(); setTimeout(() => send({ t: 'join', inv: SLUG, room: '', name: W.guest, look: W.lookIdx || 0, scene: sceneId() }), 800); break;
    }
  }

  /* ================================================== avatar tamu lain */
  function getRemote(id) {
    let r = remotes.get(id); if (r) return r;
    const pl = players.get(id); if (!pl) return null;
    const looks = W.PLAYER_LOOKS || [];
    const sheet = W.sprites.human(looks[pl.look % (looks.length || 1)] || looks[0]);
    const bb = W.makeBB(sheet); bb.mesh.visible = false; W.scene.add(bb.mesh);
    const label = W.makeLabel(pl.name); label.visible = false; W.scene.add(label);
    r = { id, name: pl.name, sheet, bb, mesh: bb.mesh, label, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, fx: 0, fz: 1, mv: 0, viewK: 0, wt: Math.random() * 4, sceneId: '', fresh: true, wave: 0, bubble: null, bubT: 0, show: false, py: 0, scale: 1 };
    remotes.set(id, r); W.extraEnts.push(r);
    return r;
  }
  function dropBubble(r) {
    if (!r.bubble) return;
    W.scene.remove(r.bubble); r.bubble.material.map.dispose(); r.bubble.material.dispose(); r.bubble = null;
  }
  function dropRemote(id) {
    const r = remotes.get(id); if (!r) return;
    W.scene.remove(r.mesh); W.scene.remove(r.label); dropBubble(r);
    r.bb.tex.dispose(); r.bb.mat.dispose(); r.label.material.map.dispose(); r.label.material.dispose();
    const i = W.extraEnts.indexOf(r); if (i >= 0) W.extraEnts.splice(i, 1);
    remotes.delete(id);
  }
  function clearRemotes() { [...remotes.keys()].forEach(dropRemote); }

  function showBubble(r, text) {
    dropBubble(r);
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    const font = '600 22px Poppins,Segoe UI,sans-serif'; x.font = font;
    const words = text.split(' '), lines = []; let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 270 && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    const L = lines.slice(0, 3); if (lines.length > 3) L[2] = L[2].slice(0, -1) + '…';
    cv.width = 320; cv.height = L.length * 28 + 26;
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,255,255,.96)'; x.strokeStyle = 'rgba(36,26,46,.9)'; x.lineWidth = 3;
    const w = Math.min(312, Math.max(...L.map(l => x.measureText(l).width)) + 28), h = cv.height - 12, x0 = (320 - w) / 2;
    x.beginPath(); x.moveTo(x0 + 12, 2); x.arcTo(x0 + w, 2, x0 + w, h, 12); x.arcTo(x0 + w, h, x0, h, 12); x.arcTo(x0, h, x0, 2, 12); x.arcTo(x0, 2, x0 + w, 2, 12); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(150, h); x.lineTo(160, h + 9); x.lineTo(170, h); x.fillStyle = 'rgba(255,255,255,.96)'; x.fill();
    x.fillStyle = '#2b2233'; L.forEach((l, i) => x.fillText(l, 160, 15 + i * 28 + 8));
    const tex = new THREE.CanvasTexture(cv);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false }));
    sp.scale.set(cv.width / 85.3, cv.height / 85.3, 1); sp.renderOrder = 22; sp.visible = false;
    W.scene.add(sp); r.bubble = sp; r.bubT = 6;
  }

  function onSnap(m) {
    if (!room || !room.active || !W.S || m.s !== W.S.id) return;
    for (const a of m.p) {
      if (a[0] === me) continue;
      const r = getRemote(a[0]); if (!r) continue;
      r.tx = a[1]; r.ty = a[2]; r.tz = a[3]; r.fx = a[4]; r.fz = a[5]; r.mv = a[6];
      if (r.fresh || r.sceneId !== m.s) { r.x = r.tx; r.y = r.ty; r.z = r.tz; r.fresh = false; r.py = r.ty; }
      r.sceneId = m.s; r.seen = performance.now();
    }
  }

  function update(dt, rgt, fwd) {
    const S = W.S, active = !!(room && room.active && joined && W.started && S);
    const nowT = performance.now();
    /* kirim posisi sendiri */
    posT += dt;
    if (active && !W.busy && posT >= 0.1) {
      posT = 0;
      const p = W.pos, mv = Math.hypot(W.vel.x, W.vel.z) > 0.9 ? 1 : 0, s = S.id;
      const ch = Math.abs(p.x - lastSent.x) > 0.03 || Math.abs(p.z - lastSent.z) > 0.03 || Math.abs(p.y - lastSent.y) > 0.03 ||
        Math.abs(W.st.faceX - lastSent.fx) > 0.05 || Math.abs(W.st.faceZ - lastSent.fz) > 0.05 || mv !== lastSent.mv || s !== lastSent.s;
      if (ch || nowT - sentAt > 1000) {
        sentAt = nowT;
        lastSent = { x: p.x, y: p.y, z: p.z, fx: W.st.faceX, fz: W.st.faceZ, mv, s };
        send({ t: 'pos', s, x: p.x, y: p.y, z: p.z, fx: W.st.faceX, fz: W.st.faceZ, mv });
      }
    }
    /* siapa saja yang digambar (terdekat, maksimal MAX_VISIBLE) */
    nearT -= dt;
    if (nearT <= 0) {
      nearT = 0.4;
      const arr = [];
      remotes.forEach(r => { r.show = false; if (active && r.sceneId === S.id && nowT - r.seen < 2500) arr.push(r); });
      arr.sort((a, b) => Math.hypot(a.x - W.pos.x, a.z - W.pos.z) - Math.hypot(b.x - W.pos.x, b.z - W.pos.z));
      arr.slice(0, MAX_VISIBLE).forEach(r => { r.show = true; });
    }
    const k = 1 - Math.exp(-12 * dt);
    remotes.forEach(r => {
      if (!r.show || !active) { r.mesh.visible = false; r.label.visible = false; if (r.bubble) r.bubble.visible = false; return; }
      r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k; r.y += (r.ty - r.y) * k;
      const gy = W.groundAt(r.x, r.z); if (r.y < gy) r.y = gy;
      r.viewK = W.pickView(r.fx, r.fz, rgt, fwd, r.viewK);
      let row = W.ROWMAP[r.viewK], col, flip = r.viewK > 4;
      const air = r.y - gy > 0.35;
      if (r.wave > 0) { r.wave -= dt; row = 5; col = Math.floor(W.t * 3) % 2; flip = false; }
      else if (air) col = r.y > r.py ? 6 : 7;
      else if (r.mv) { r.wt += dt * (2.2 + 1.3 * 0.9 * 3); col = 2 + (Math.floor(r.wt) % 4); const si = Math.floor(r.wt) % 4; if (si !== r.ls && (si === 0 || si === 2)) W.stepAt(r.x, r.z); r.ls = si; }
      else col = Math.floor(W.t / 0.55 + (r.wt | 0)) % 2;
      r.py = r.y;
      W.setFrame(r.bb.tex, r.sheet, col, row);
      r.mesh.position.set(r.x, r.y, r.z); r.mesh.rotation.y = W.cam.yaw; r.mesh.rotation.x = -W.cam.pitch * 0.55;
      const sit = seatOf.has(r.id) && !air;
      if (sit) { W.setFrame(r.bb.tex, r.sheet, 2 + W.ROWMAP[r.viewK], 5); r.mesh.position.y += 0.19; const sd = (W.S && W.S.seats || []).find(q => q.id === seatOf.get(r.id)); if (sd) { r.mesh.position.x += sd.fx * W.SIT_FWD; r.mesh.position.z += sd.fz * W.SIT_FWD; } }
      r.mesh.scale.set(flip ? -1 : 1, 1, 1); r.mesh.visible = true;
      const near = Math.hypot(r.x - W.pos.x, r.z - W.pos.z) < 16 && !W.fps && !W.cine;
      r.label.visible = near; r.label.position.set(r.x, r.y + (sit ? 2.0 : 2.45), r.z);
      if (r.bubble) {
        r.bubT -= dt;
        if (r.bubT <= 0) dropBubble(r);
        else { r.bubble.visible = !W.cine; r.bubble.position.set(r.x, r.y + 3.55 + r.bubble.scale.y / 2, r.z); }
      }
    });
  }

  /* ============================================================= mulai */
  function start() {
    injectUI();
    /* API untuk modul lain (obrolan suara) */
    W.multi = { faceSameGender, send, on: f => listeners.push(f), me: () => me, joined: () => joined, active: () => !!(room && room.active && joined), players, remotes, scene: () => sceneId(), stopped: () => stopped };
    W.afterUpdate = update;
    W.onSeat = s => send(s ? { t: 'sit', seat: s.id } : { t: 'stand' });
    const timer = setInterval(() => {
      if (!W.started) return;
      clearInterval(timer);
      connect();
    }, 400);
    window.addEventListener('beforeunload', () => { stopped = true; try { ws && ws.close(); } catch (e) { } });
  }

  fetch(BASE + '/api/rooms/' + SLUG, { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : null))
    .then(j => { if (j && j.ok && j.enabled) start(); })
    .catch(() => { /* tanpa server: undangan tetap berjalan sendiri */ });
})();
