#!/usr/bin/env node
/*
 * SERVER UNDANGAN — satu file, tanpa dependency (cukup Node.js 18+)
 *
 *   node server.js            -> http://localhost:3000
 *   PORT=8080 node server.js  -> ganti port
 *
 * Halaman:
 *   /                     landing page penjualan (index.html di root)
 *   /admin                halaman admin (template, undangan, room, pengaturan)
 *   /edit                 halaman pemilik undangan (masuk dengan akun undangan, hanya undangannya sendiri)
 *   /templates/<id>/      template undangan (juga berfungsi sebagai contoh/demo)
 *   /undangan/<slug>/     undangan milik pelanggan (dibuat dari admin atau diunggah ke folder ini)
 *
 * API publik (dipakai landing page dan index.html undangan):
 *   GET  /api/katalog           daftar template + contoh + nomor WhatsApp penjual
 *   GET  /api/rooms/<slug>      daftar room undangan dan jumlah tamu yang sedang online
 *   WS   /ws                    room: tamu saling bertemu dan ngobrol (lihat README)
 *
 * API admin (cookie sesi): /api/admin/...  (lihat README)
 * API pemilik undangan (cookie sesi terpisah): /api/user/...
 *
 * Data (akun admin, undangan, room) disimpan di data/data.json (ubah dengan env DATA_FILE).
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const vm = require('vm');

/* ====================================================================
 *  KONFIGURASI
 * ==================================================================== */
const ROOT = __dirname;
const PORT = parseInt(process.env.PORT, 10) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_FILE = process.env.DATA_FILE || path.join(ROOT, 'data', 'data.json');
const TEMPLATES_DIR = path.resolve(process.env.TEMPLATES_DIR || path.join(ROOT, 'templates'));
const INVITES_DIR = path.resolve(process.env.INVITES_DIR || path.join(ROOT, 'undangan'));
const MAX_UPLOAD = (parseInt(process.env.MAX_UPLOAD_MB, 10) || 60) * 1024 * 1024;
const MAX_UNZIPPED = 300 * 1024 * 1024;
const MAX_AUDIO = 12 * 1024 * 1024;   // audio speaker unggahan
const MAX_SPRITE = 800 * 1024;   // sprite karakter unggahan
const MAX_ZIP_FILES = 4000;
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const MAX_CONN_PER_IP = parseInt(process.env.MAX_CONN_PER_IP, 10) || 30;
const WA_DEFAULT = '6282132503180';

const ROOM_LIMIT = 200;           // batas keras kapasitas satu room
const CHAT_HISTORY = 40;
const TICK_MS = 100;
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const WS_MAX_PAYLOAD = 12288;   // cukup untuk SDP WebRTC dan potongan audio cadangan (obrolan suara)
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const now = () => Date.now();

/* ====================================================================
 *  UTIL
 * ==================================================================== */
function httpErr(code, message) { const e = new Error(message); e.status = code; return e; }
function num(v, min, max, def) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, n));
}
const CTRL_RE = new RegExp('[\\u0000-\\u001f\\u007f<>\\u200b-\\u200f\\u2028-\\u202e\\u2066-\\u2069\\ufeff]', 'g');
function cleanText(s, max) {
  const t = String(s == null ? '' : s)
    .replace(CTRL_RE, ' ')
    .replace(/\s+/g, ' ').trim();
  return Array.from(t).slice(0, max).join('');
}
function cleanSlug(s) {
  const t = String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  return t;
}
function validSlug(s) { return typeof s === 'string' && s.length >= 2 && s.length <= 40 && SLUG_RE.test(s); }
function cleanPhone(s) {
  let d = String(s || '').replace(/[^0-9]/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  return d.length >= 9 && d.length <= 16 ? d : '';
}
function hashPw(pw, salt) { return crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function sameHex(a, b) {
  const x = Buffer.from(String(a), 'hex'), y = Buffer.from(String(b), 'hex');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}
function rid(n) { return crypto.randomBytes(n).toString('hex'); }
function isDir(p) { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } }
function isFile(p) { try { return fs.statSync(p).isFile(); } catch (e) { return false; } }
function rmrf(p) { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) { } }

/* ====================================================================
 *  DATA (JSON di disk)
 * ==================================================================== */
const ROOM_DEFAULTS = { enabled: true, min: 1, max: 20, chat: true, chatMax: 140, autoCreate: true, maxRooms: 10, voice: false, micAuto: false };   // voice = obrolan suara (WebRTC), bawaan MATI

function normRoomCfg(c, base) {
  const b = Object.assign({}, ROOM_DEFAULTS, base || {});
  c = c || {};
  const max = num(c.max != null ? c.max : b.max, 1, ROOM_LIMIT, b.max);
  const min = Math.min(num(c.min != null ? c.min : b.min, 1, ROOM_LIMIT, b.min), max);
  return {
    enabled: c.enabled != null ? !!c.enabled : !!b.enabled,
    min, max,
    chat: c.chat != null ? !!c.chat : !!b.chat,
    voice: c.voice != null ? !!c.voice : !!b.voice,
    micAuto: c.micAuto != null ? !!c.micAuto : !!b.micAuto,   // mikrofon langsung menyala saat tamu masuk room (butuh obrolan suara aktif)
    chatMax: num(c.chatMax != null ? c.chatMax : b.chatMax, 20, 400, b.chatMax),
    autoCreate: c.autoCreate != null ? !!c.autoCreate : !!b.autoCreate,
    maxRooms: num(c.maxRooms != null ? c.maxRooms : b.maxRooms, 1, 100, b.maxRooms)
  };
}

/* server ICE (STUN/TURN) untuk obrolan suara; dikirim ke tamu saat bergabung ke room. Kredensial TURN statis memang terlihat oleh peramban tamu. */
function normIce(v) {
  if (typeof v === 'string') { const t = v.trim(); if (!t) return []; try { v = JSON.parse(t); } catch (e) { throw httpErr(400, 'Daftar server ICE harus berupa JSON yang valid.'); } }
  if (v == null || v === '') return [];
  if (!Array.isArray(v)) throw httpErr(400, 'Daftar server ICE harus berupa array JSON.');
  if (v.length > 6) throw httpErr(400, 'Maksimal 6 server ICE.');
  return v.map(e => {
    if (!e || typeof e !== 'object') throw httpErr(400, 'Tiap server ICE harus berupa objek {urls, username, credential}.');
    const urls = (Array.isArray(e.urls) ? e.urls : [e.urls]).map(String);
    if (!urls.length || urls.length > 6 || urls.some(x => !/^(stun|stuns|turn|turns):[^\s"'<>]{3,200}$/i.test(x))) throw httpErr(400, 'Alamat server ICE harus diawali stun:, turn:, atau turns:.');
    const o = { urls: urls.length === 1 ? urls[0] : urls };
    if (e.username != null && e.username !== '') o.username = String(e.username).slice(0, 200);
    if (e.credential != null && e.credential !== '') o.credential = String(e.credential).slice(0, 200);
    return o;
  });
}
function freshDB() {
  const first = !process.env.ADMIN_PASSWORD;
  const pw = process.env.ADMIN_PASSWORD || rid(24); // tanpa ADMIN_PASSWORD: password dibuat pemilik di halaman admin (/setup)
  const salt = rid(16);
  const user = process.env.ADMIN_USER || 'admin';
  console.log('\n  Akun admin dibuat (pengguna: ' + user + ').' + (first ? '\n  Buka /admin: kamu akan diminta membuat password baru saat pertama kali masuk.' : '') + '\n');
  return {
    v: 1,
    admin: { user, salt, hash: hashPw(pw, salt), initial: first },
    settings: { whatsapp: WA_DEFAULT },
    defaults: Object.assign({}, ROOM_DEFAULTS),
    invitations: {},
    rooms: {}
  };
}
function loadDB() {
  let j = null;
  try { j = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') console.error('Gagal membaca ' + DATA_FILE + ':', e.message); }
  if (!j || !j.admin) { j = freshDB(); }
  j.settings = Object.assign({ whatsapp: WA_DEFAULT }, j.settings);
  j.defaults = normRoomCfg(j.defaults);
  j.invitations = j.invitations || {};
  j.rooms = j.rooms || {};
  return j;
}
const DB = loadDB();
let saveTimer = null;
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB, null, 1));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error('Gagal menyimpan data:', e.message); }
}
function save() { if (!saveTimer) saveTimer = setTimeout(saveNow, 150); }
saveNow();
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { saveNow(); hadirFlush(); process.exit(0); });

/* ====================================================================
 *  TEMPLATE & UNDANGAN (folder)
 * ==================================================================== */
function templateDir(id) { return validSlug(id) ? path.join(TEMPLATES_DIR, id) : null; }
function inviteDir(slug) { return validSlug(slug) ? path.join(INVITES_DIR, slug) : null; }

/* bawaan room khusus template (template.json -> "room": { "max": 10, "voice": true, "micAuto": true }) */
function tplRoom(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const o = {};
  if (r.max != null) o.max = num(r.max, 1, ROOM_LIMIT, 20);
  if (r.min != null) o.min = num(r.min, 1, ROOM_LIMIT, 1);
  if (r.voice != null) o.voice = !!r.voice;
  if (r.micAuto != null) o.micAuto = !!r.micAuto;
  if (r.chat != null) o.chat = !!r.chat;
  return Object.keys(o).length ? o : null;
}
function readTemplateMeta(id) {
  const dir = templateDir(id);
  if (!dir || !isFile(path.join(dir, 'index.html'))) return null;
  let m = {};
  try { m = JSON.parse(fs.readFileSync(path.join(dir, 'template.json'), 'utf8')); } catch (e) { }
  const preview = ['preview.jpg', 'preview.png', 'preview.webp'].find(f => isFile(path.join(dir, f)));
  return {
    id,
    name: cleanText(m.name || id, 80),
    description: cleanText(m.description || '', 300),
    category: cleanText(m.category || 'Pernikahan', 40),
    room: tplRoom(m.room),
    hasConfig: isFile(path.join(dir, 'config.js')),
    demo: '/templates/' + id + '/',
    preview: preview ? '/templates/' + id + '/' + preview : null
  };
}
function listTemplates() {
  let names = [];
  try { names = fs.readdirSync(TEMPLATES_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch (e) { }
  return names.sort().map(readTemplateMeta).filter(Boolean);
}

/* Membaca window.UNDANGAN dari config.js tanpa menjalankan apa pun selain skrip itu sendiri (di vm terbatas). */
function readConfigFile(dir) {
  const f = path.join(dir, 'config.js');
  if (!isFile(f) || fs.statSync(f).size > 400 * 1024) return null;
  const sandbox = Object.create(null);
  sandbox.window = {};
  const ctx = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { timeout: 1000 }); } catch (e) { throw httpErr(422, 'config.js tidak bisa dibaca: ' + e.message); }
  const d = sandbox.window && sandbox.window.UNDANGAN;
  if (!d || typeof d !== 'object') return null;
  return JSON.parse(JSON.stringify(d));
}
function configJs(data, title) {
  return '/* =====================================================================\n' +
    '   DATA UNDANGAN: ' + String(title || '').replace(/\*\//g, '') + '\n' +
    '   Dibuat oleh server undangan. Boleh diubah lewat halaman admin\n' +
    '   (Undangan > Data) atau langsung di file ini.\n' +
    '   ===================================================================== */\n' +
    'window.UNDANGAN = ' + JSON.stringify(data, null, 2) + ';\n';
}
function copyTemplate(id, dest) {
  const src = templateDir(id);
  const skip = new Set(['template.json', 'README.md', 'preview.jpg', 'preview.png', 'preview.webp']);
  fs.cpSync(src, dest, {
    recursive: true,
    filter: (s) => !skip.has(path.relative(src, s)) && !path.basename(s).startsWith('.')
  });
}

/* ---------- ZIP (pembaca minimal; inflate lewat zlib bawaan) ---------- */
function readZip(buf) {
  if (buf.length < 22) throw httpErr(400, 'File ZIP tidak valid.');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw httpErr(400, 'File ZIP tidak valid (bukan arsip .zip).');
  const total = buf.readUInt16LE(eocd + 10), cdOff = buf.readUInt32LE(eocd + 16);
  if (total === 0xffff || cdOff === 0xffffffff) throw httpErr(400, 'ZIP64 tidak didukung. Kompres ulang dengan ZIP biasa.');
  const out = [];
  let p = cdOff;
  for (let i = 0; i < total; i++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw httpErr(400, 'Struktur ZIP rusak.');
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24);
    const nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
    const ext = buf.readUInt32LE(p + 38), lho = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + el + cl;
    out.push({ name, flags, method, csize, size, ext, lho });
  }
  return out;
}
function extractZip(buf, dest) {
  const entries = readZip(buf);
  const keep = [];
  for (const e of entries) {
    let n = e.name.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
    if (!n || n.endsWith('/')) continue;                       // folder
    if (((e.ext >>> 16) & 0o170000) === 0o120000) continue;     // symlink
    const segs = n.split('/');
    if (n.startsWith('/') || /^[a-zA-Z]:/.test(n) || n.includes('\0') || segs.some(s => s === '..')) throw httpErr(400, 'ZIP berisi path yang tidak aman: ' + cleanText(n, 80));
    if (segs[0] === '__MACOSX' || segs.some(s => s.startsWith('.')) || segs[segs.length - 1] === 'Thumbs.db') continue;
    if (e.flags & 1) throw httpErr(400, 'ZIP terenkripsi (password) tidak didukung.');
    keep.push({ e, segs });
  }
  if (!keep.length) throw httpErr(400, 'ZIP kosong.');
  if (keep.length > MAX_ZIP_FILES) throw httpErr(400, 'ZIP berisi terlalu banyak file (maks ' + MAX_ZIP_FILES + ').');
  let declared = 0; for (const k of keep) declared += k.e.size;
  if (declared > MAX_UNZIPPED) throw httpErr(400, 'Isi ZIP terlalu besar setelah diekstrak.');
  // jika semua file ada di dalam satu folder teratas, buang folder itu
  let strip = 0;
  if (keep.every(k => k.segs.length > 1 && k.segs[0] === keep[0].segs[0])) strip = 1;
  const files = keep.map(k => ({ e: k.e, rel: k.segs.slice(strip).join('/') }));
  if (!files.some(f => f.rel === 'index.html')) throw httpErr(400, 'ZIP harus memiliki index.html di dalamnya (di tingkat paling atas).');
  fs.mkdirSync(dest, { recursive: true });
  let written = 0;
  for (const f of files) {
    const e = f.e;
    if (e.lho + 30 > buf.length || buf.readUInt32LE(e.lho) !== 0x04034b50) throw httpErr(400, 'Struktur ZIP rusak.');
    const start = e.lho + 30 + buf.readUInt16LE(e.lho + 26) + buf.readUInt16LE(e.lho + 28);
    const raw = buf.subarray(start, start + e.csize);
    let data;
    if (e.method === 0) data = raw;
    else if (e.method === 8) {
      try { data = zlib.inflateRawSync(raw, { maxOutputLength: e.size + 1 }); } catch (err) { throw httpErr(400, 'Gagal mengekstrak ' + cleanText(f.rel, 80)); }
    } else throw httpErr(400, 'Metode kompresi ZIP tidak didukung pada ' + cleanText(f.rel, 80));
    if (data.length !== e.size) throw httpErr(400, 'Ukuran file tidak cocok pada ' + cleanText(f.rel, 80));
    written += data.length;
    if (written > MAX_UNZIPPED) throw httpErr(400, 'Isi ZIP terlalu besar setelah diekstrak.');
    const target = path.resolve(dest, f.rel);
    if (target !== dest && !target.startsWith(dest + path.sep)) throw httpErr(400, 'Path tidak aman di ZIP.');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, data);
  }
  return files.length;
}
/* ekstrak ke folder sementara dulu, baru dipindah (atomik) */
function installZip(buf, baseDir, id) {
  fs.mkdirSync(baseDir, { recursive: true });
  const tmp = path.join(baseDir, '.tmp-' + rid(6));
  try {
    const n = extractZip(buf, tmp);
    const dest = path.join(baseDir, id);
    if (fs.existsSync(dest)) throw httpErr(409, 'Sudah ada: ' + id);
    fs.renameSync(tmp, dest);
    return n;
  } finally { rmrf(tmp); }
}

/* ---------- registri undangan ---------- */
function newInvitation(slug, title, template, extra) {
  const inv = Object.assign({
    slug, title: cleanText(title || slug, 80), template: template || null, created: now(),
    showOnLanding: false, roomCfg: normRoomCfg({}, DB.defaults)
  }, extra || {});
  DB.invitations[slug] = inv;
  ensureRooms(slug);
  save();
  return inv;
}
/* folder yang diletakkan manual (mis. diunggah lewat FTP/scp) di undangan/ otomatis terdaftar */
function adoptFolders() {
  let names = [];
  try { names = fs.readdirSync(INVITES_DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch (e) { }
  for (const n of names) {
    if (!validSlug(n) || DB.invitations[n]) continue;
    if (isFile(path.join(INVITES_DIR, n, 'index.html'))) newInvitation(n, n, null);
  }
}
/* demo template mengikuti bawaan room dari template.json; berlaku juga untuk demo yang sudah tersimpan sebelum template punya bawaan (sekali tiap bawaan berubah) */
function syncDemoRoom(inv, meta) {
  const sig = JSON.stringify(meta.room || null);
  if (inv.tplRoomSig === sig) return;
  inv.tplRoomSig = sig;
  if (meta.room) {
    inv.roomCfg = normRoomCfg(meta.room, inv.roomCfg);
    for (const d of DB.rooms[inv.slug] || []) { if (meta.room.max != null) d.max = inv.roomCfg.max; if (meta.room.min != null) d.min = inv.roomCfg.min; }
  }
  save();
}
function getInv(slug) {
  if (typeof slug !== 'string') return null;
  let inv = DB.invitations[slug];
  if (inv) {
    if (inv.demo) { const meta = readTemplateMeta(inv.template); if (!meta) return null; syncDemoRoom(inv, meta); }
    else if (!isFile(path.join(INVITES_DIR, slug, 'index.html'))) return null;
    return inv;
  }
  if (slug.startsWith('demo-')) {
    const tid = slug.slice(5);
    const meta = validSlug(tid) && readTemplateMeta(tid);
    if (meta) return newInvitation(slug, 'Demo ' + meta.name, tid, { demo: true, roomCfg: normRoomCfg({}, Object.assign({}, DB.defaults, meta.room || {})) });
    return null;
  }
  if (validSlug(slug) && isFile(path.join(INVITES_DIR, slug, 'index.html'))) return newInvitation(slug, slug, null);
  return null;
}
function invUrl(inv) { return inv.demo ? '/templates/' + inv.template + '/' : '/undangan/' + inv.slug + '/'; }

/* ---------- letak slug di alamat ----------
   'belakang' (bawaan): domain.com/undangan/<slug>/ , jalan di hosting mana pun.
   'depan': <slug>.domain.com , butuh DNS dan SSL wildcard. Alamat model belakang tetap hidup. */
const LABEL_DNS = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
const lokal = d => d === 'localhost' || d.endsWith('.localhost');
function alamatCfg() { const a = DB.settings.alamat || {}; return { mode: a.mode === 'depan' && a.domain ? 'depan' : 'belakang', domain: a.domain || '' }; }
function normAlamat(x) {
  const mode = x && x.mode === 'depan' ? 'depan' : 'belakang';
  const domain = String((x && x.domain) || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/:?#].*$/, '').replace(/^(\*|www)\./, '').replace(/\.$/, '');
  const sah = domain === 'localhost' || (domain.length <= 190 && domain.includes('.') && /[a-z]/.test(domain.split('.').pop()) && domain.split('.').every(l => LABEL_DNS.test(l)));
  if (domain && !sah) throw httpErr(400, 'Domain tidak valid. Contoh: domainmu.com');
  if (mode === 'depan' && !domain) throw httpErr(400, 'Isi domain dulu untuk slug di depan.');
  return { mode, domain };
}
function invLink(inv) {
  const a = alamatCfg();
  if (a.mode !== 'depan' || inv.demo || inv.slug === 'www' || !LABEL_DNS.test(inv.slug)) return invUrl(inv);
  return (lokal(a.domain) ? 'http://' : 'https://') + inv.slug + '.' + a.domain + (lokal(a.domain) ? ':' + PORT : '') + '/';
}
/* slug dari nama host, mis. budi.domainmu.com -> budi */
function slugHost(req) {
  const a = alamatCfg();
  if (a.mode !== 'depan') return '';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  if (!host.endsWith('.' + a.domain)) return '';
  const slug = host.slice(0, -a.domain.length - 1);
  return slug !== 'www' && LABEL_DNS.test(slug) && Object.prototype.hasOwnProperty.call(DB.invitations, slug) && !DB.invitations[slug].demo ? slug : '';
}

/* ---------- definisi room (persisten) ---------- */
function ensureRooms(slug) {
  const list = DB.rooms[slug] || (DB.rooms[slug] = []);
  const inv = DB.invitations[slug];
  if (!list.length && inv) list.push({ id: rid(3), name: 'Ruang 1', min: inv.roomCfg.min, max: inv.roomCfg.max });
  return list;
}
function roomDef(slug, id) { return (DB.rooms[slug] || []).find(r => r.id === id) || null; }
function nextRoomName(slug) {
  const used = new Set((DB.rooms[slug] || []).map(r => r.name));
  for (let i = 1; i < 1000; i++) { const n = 'Ruang ' + i; if (!used.has(n)) return n; }
  return 'Ruang ' + rid(2);
}

/* ====================================================================
 *  MASA AKTIF (hanya admin yang boleh mengubah)
 *  aktif = undangan bisa dibuka, temu = room bertemu, obrol = chat teks dan suara.
 *  Tiap ujung disimpan sebagai milidetik epoch; null = tanpa batas. Demo tidak dibatasi.
 * ==================================================================== */
const JADWAL_KEYS = ['aktif', 'temu', 'obrol'];
const JADWAL_NAMA = { aktif: 'Undangan', temu: 'Fitur bertemu', obrol: 'Fitur ngobrol' };
function normJadwal(input, cur) {
  const out = {};
  for (const k of JADWAL_KEYS) {
    let w = input && input[k] !== undefined ? input[k] : cur && cur[k];
    w = w || {};
    const t = v => {
      if (v == null || v === '') return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0 || n > 8.64e15) throw httpErr(400, JADWAL_NAMA[k] + ': waktu tidak valid.');
      return Math.round(n);
    };
    const dari = t(w.dari), sampai = t(w.sampai);
    if (dari != null && sampai != null && dari >= sampai) throw httpErr(400, JADWAL_NAMA[k] + ': waktu "sampai" harus sesudah waktu "dari".');
    out[k] = { dari, sampai };
  }
  return out;
}
/* 'belum' | 'aktif' | 'berakhir' */
function statusJadwal(inv, k, t) {
  const w = inv && !inv.demo && inv.jadwal && inv.jadwal[k];
  if (!w) return 'aktif';
  t = t || now();
  if (w.dari != null && t < w.dari) return 'belum';
  if (w.sampai != null && t >= w.sampai) return 'berakhir';
  return 'aktif';
}
const terbuka = (inv, k) => statusJadwal(inv, k) === 'aktif';
const roomOpen = inv => !!inv.roomCfg.enabled && terbuka(inv, 'aktif') && terbuka(inv, 'temu');
const chatNow = inv => !!inv.roomCfg.chat && terbuka(inv, 'obrol');
const voiceNow = inv => !!inv.roomCfg.voice && terbuka(inv, 'obrol');
const flagSig = inv => (chatNow(inv) ? 'c' : '-') + (voiceNow(inv) ? 'v' : '-');

/* ====================================================================
 *  AKUN PEMILIK UNDANGAN (satu per undangan)
 * ==================================================================== */
const USER_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;
function slugByUser(user) { return Object.keys(DB.invitations).find(s => DB.invitations[s].akun && DB.invitations[s].akun.user === user) || null; }
/* memvalidasi masukan akun dan mengembalikan objek akun baru (belum disimpan) */
function makeAkun(input, slug, cur) {
  const user = String((input && input.user) || '').trim().toLowerCase();
  const pw = String((input && input.password) || '');
  if (!USER_RE.test(user)) throw httpErr(400, 'Username 3-32 karakter: huruf kecil, angka, titik, strip, atau garis bawah.');
  const owner = slugByUser(user);
  if (owner && owner !== slug) throw httpErr(409, 'Username "' + user + '" sudah dipakai undangan lain.');
  if (!pw && cur) return { user, salt: cur.salt, hash: cur.hash };
  if (pw.length < 8) throw httpErr(400, 'Password undangan minimal 8 karakter.');
  const salt = rid(16);
  return { user, salt, hash: hashPw(pw, salt) };
}

/* ====================================================================
 *  DAFTAR PENGUNJUNG: satu berkas per undangan, di samping data.json
 *  Satu baris = satu peramban + satu nama; kunjungan ulang hanya memperbarui waktunya.
 * ==================================================================== */
const HADIR_MAX = 1000;          // per undangan; bila penuh, yang paling lama tidak berkunjung dibuang
const HADIR_MAX_PER_IP = 300;    // agar satu sumber tidak bisa menggusur seluruh daftar
const HADIR_DIR = path.join(path.dirname(DATA_FILE), 'hadir');
const hadirCache = new Map(), hadirDirty = new Set(), hadirHits = new Map();
let hadirTimer = null;
const hadirFile = slug => path.join(HADIR_DIR, slug + '.json');
function hadirList(slug) {
  let a = hadirCache.get(slug);
  if (!a) {
    try { a = JSON.parse(fs.readFileSync(hadirFile(slug), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') console.error('Gagal membaca daftar pengunjung ' + slug + ':', e.message); }
    if (!Array.isArray(a)) a = [];
    hadirCache.set(slug, a);
  }
  return a;
}
function hadirFlush() {
  clearTimeout(hadirTimer); hadirTimer = null;
  for (const slug of hadirDirty) {
    try {
      fs.mkdirSync(HADIR_DIR, { recursive: true });
      fs.writeFileSync(hadirFile(slug) + '.tmp', JSON.stringify(hadirList(slug)));
      fs.renameSync(hadirFile(slug) + '.tmp', hadirFile(slug));
    } catch (e) { console.error('Gagal menyimpan daftar pengunjung:', e.message); }
  }
  hadirDirty.clear();
}
function hadirSave(slug) { hadirDirty.add(slug); if (!hadirTimer) hadirTimer = setTimeout(hadirFlush, 5000); }
function hadirHapus(slug) { hadirCache.delete(slug); hadirDirty.delete(slug); rmrf(hadirFile(slug)); }
/* nama HP sebisanya dari User-Agent; peramban tidak memberikan IMEI atau nomor seri */
function namaPerangkat(ua) {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Lainnya';
  const mod = (ua.match(/Android [\d.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/) || [])[1];
  const br = /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Edg/.test(ua) ? 'Edge' : /OPR|Opera/.test(ua) ? 'Opera' : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV/.test(ua) ? 'Facebook' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
  return cleanText([os, mod && mod !== 'K' && mod !== 'wv' ? mod : '', br].filter(Boolean).join(' · '), 80);
}
async function catatHadir(req, res, slug) {
  if (req.method !== 'POST' || !/^application\/json/.test(String(req.headers['content-type'] || ''))) throw httpErr(405, 'Method not allowed');
  const ip = clientIp(req).slice(0, 60), t = now();
  const h = hadirHits.get(ip) || { n: 0, reset: t + 60000 };
  if (h.reset < t) { h.n = 0; h.reset = t + 60000; }
  hadirHits.set(ip, h);
  if (++h.n > 900) throw httpErr(429, 'Terlalu sering.');
  const body = await readBody(req, 2048);
  let b; try { b = JSON.parse(body.toString('utf8')); } catch (e) { b = null; }
  const inv = validSlug(slug) ? DB.invitations[slug] : null;
  if (!b || !/^[a-f0-9]{24}$/.test(String(b.id))) throw httpErr(400, 'Data tidak valid.');
  // demo tidak dicatat; admin dan pemilik yang sedang memeriksa undangannya juga tidak
  if (!inv || inv.demo || !terbuka(inv, 'aktif') || authOf(req) || (userOf(req) || {}).slug === slug) return json(res, 200, { ok: true, dicatat: false });
  const list = hadirList(slug), nama = cleanText(b.nama, 40), low = nama.toLowerCase();
  const sama = list.filter(x => x.id === b.id);
  let e = sama.find(x => x.nama.toLowerCase() === low) || (nama ? sama.find(x => !x.nama) : sama.sort((x, y) => y.akhir - x.akhir)[0]);
  if (!e) {
    const dariIp = list.filter(x => x.ip === ip);
    const buang = dariIp.length >= HADIR_MAX_PER_IP ? dariIp : list.length >= HADIR_MAX ? list : null;
    if (buang) list.splice(list.indexOf(buang.reduce((a, x) => (x.akhir < a.akhir ? x : a))), 1);
    e = { id: b.id, nama, awal: t, akhir: 0, kali: 0, detik: 0, masuk: false };
    list.push(e);
  }
  if (t - e.akhir > 30 * 60000) e.kali++;   // dihitung kunjungan baru setelah jeda 30 menit
  if (nama) e.nama = nama;
  // lama membuka: tidak boleh melebihi waktu yang benar-benar berlalu, agar tidak bisa digelembungkan
  const detik = Math.min(60, Math.max(0, Number(b.detik) || 0), (t - e.akhir) / 1000 + 2);
  e.detik = Math.round(((e.detik || 0) + detik) * 10) / 10;
  e.akhir = t; e.ip = ip; e.masuk = e.masuk || b.masuk === true;
  e.hp = namaPerangkat(String(req.headers['user-agent'] || ''));
  e.layar = /^\d{2,5}x\d{2,5}$/.test(String(b.layar)) ? b.layar : '';
  hadirSave(slug);
  return json(res, 200, { ok: true, dicatat: true });
}
setInterval(() => { const t = now(); for (const [k, v] of hadirHits) if (v.reset < t) hadirHits.delete(k); }, 60000);

/* ====================================================================
 *  KIRIMAN TAMU: konfirmasi kehadiran (RSVP) dan buku tamu
 *  data/rsvp/<slug>.json dan data/ucapan/<slug>.json
 * ==================================================================== */
const KIRIMAN_MAX = { rsvp: 2000, ucapan: 1000 };
const KIRIMAN_MAX_PER_IP = 100;
const JAWABAN = ['Insya Allah hadir', 'Hadir bersama keluarga', 'Mohon maaf, belum bisa hadir'];
const kirimanCache = new Map(), kirimanHits = new Map();
const kirimanFile = (jenis, slug) => path.join(path.dirname(DATA_FILE), jenis, slug + '.json');
function kirimanList(jenis, slug) {
  const k = jenis + '/' + slug;
  let a = kirimanCache.get(k);
  if (!a) {
    try { a = JSON.parse(fs.readFileSync(kirimanFile(jenis, slug), 'utf8')); }
    catch (e) { if (e.code !== 'ENOENT') { console.error('Gagal membaca ' + k + ':', e.message); throw httpErr(500, 'Data tidak terbaca.'); } }
    if (!Array.isArray(a)) a = [];
    kirimanCache.set(k, a);
  }
  return a;
}
/* langsung ditulis: tamu tidak boleh kehilangan konfirmasinya bila server dimatikan */
function kirimanSimpan(jenis, slug) {
  const f = kirimanFile(jenis, slug);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(kirimanList(jenis, slug)));
  fs.renameSync(f + '.tmp', f);
}
function kirimanHapus(jenis, slug) { kirimanCache.delete(jenis + '/' + slug); rmrf(kirimanFile(jenis, slug)); }
async function terimaKiriman(req, res, jenis, slug) {
  if (req.method !== 'POST' || !/^application\/json/.test(String(req.headers['content-type'] || ''))) throw httpErr(405, 'Method not allowed');
  const ip = clientIp(req).slice(0, 60), t = now();
  const hit = kirimanHits.get(ip) || { n: 0, reset: t + 60000 };
  if (hit.reset < t) { hit.n = 0; hit.reset = t + 60000; }
  kirimanHits.set(ip, hit);
  if (++hit.n > 60) throw httpErr(429, 'Terlalu sering.');
  const body = await readBody(req, 4096);
  let b; try { b = JSON.parse(body.toString('utf8')); } catch (e) { b = null; }
  if (!b || !/^[a-f0-9]{24}$/.test(String(b.id))) throw httpErr(400, 'Data tidak valid.');
  const inv = validSlug(slug) ? DB.invitations[slug] : null;
  if (!inv || inv.demo || !terbuka(inv, 'aktif')) return json(res, 200, { ok: true, dicatat: false });
  const nama = cleanText(b.nama, 40) || '(tanpa nama)';
  const list = kirimanList(jenis, slug);
  let e;
  if (jenis === 'rsvp') {
    if (!JAWABAN.includes(b.jawab)) throw httpErr(400, 'Pilihan konfirmasi tidak dikenal.');
    // satu tamu (peramban + nama) satu konfirmasi: yang terbaru menggantikan
    e = list.find(x => x.id === b.id && x.nama.toLowerCase() === nama.toLowerCase());
    if (!e) e = { kunci: rid(6), id: b.id, nama };
    else list.splice(list.indexOf(e), 1);
    e.jawab = b.jawab;
    e.jumlah = b.jawab === JAWABAN[2] ? 0 : Math.min(10, Math.max(0, parseInt(b.jumlah, 10) || 0));
  } else {
    const pesan = cleanText(b.pesan, 240);
    if (!pesan) throw httpErr(400, 'Ucapan kosong.');
    if (list.some(x => x.id === b.id && x.nama === nama && x.pesan === pesan)) return json(res, 200, { ok: true, dicatat: true });
    e = { kunci: rid(6), id: b.id, nama, pesan };
  }
  e.waktu = t; e.ip = ip;
  // penuh: buang yang terlama, dari pengirim yang sama lebih dulu agar satu sumber tidak menggusur yang lain
  const dariIp = list.filter(x => x.ip === ip);
  if (dariIp.length >= KIRIMAN_MAX_PER_IP) list.splice(list.indexOf(dariIp[0]), 1);
  else if (list.length >= KIRIMAN_MAX[jenis]) list.shift();
  list.push(e);
  kirimanSimpan(jenis, slug);
  return json(res, 200, { ok: true, dicatat: true });
}
setInterval(() => { const t = now(); for (const [k, v] of kirimanHits) if (v.reset < t) kirimanHits.delete(k); }, 60000);

/* ====================================================================
 *  CADANGAN: seluruh data dan folder undangan dalam satu ZIP
 * ==================================================================== */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function daftarFile(dir, nama, out) {
  let isi = [];
  try { isi = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { if (e.code !== 'ENOENT') throw e; return out; }
  for (const d of isi) {
    const f = path.join(dir, d.name), n = nama + '/' + d.name;
    if (d.isDirectory()) daftarFile(f, n, out);
    else if (d.isFile() && !d.name.endsWith('.tmp')) out.push([f, n]);   // symlink dilewati
  }
  return out;
}
async function kirimCadangan(res) {
  saveNow(); hadirFlush();
  const dir = path.dirname(DATA_FILE);
  const files = [];
  if (isFile(DATA_FILE)) files.push([DATA_FILE, 'data/data.json']);
  for (const k of ['hadir', 'rsvp', 'ucapan']) daftarFile(path.join(dir, k), 'data/' + k, files);
  daftarFile(INVITES_DIR, 'undangan', files);
  if (files.length > 65000) throw httpErr(400, 'Terlalu banyak file untuk satu ZIP. Salin folder data/ dan undangan/ langsung dari server.');
  const d = new Date(), tgl = d.toISOString().slice(0, 10);
  const dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  res.writeHead(200, Object.assign({ 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="cadangan-undangan-' + tgl + '.zip"', 'Cache-Control': 'no-store' }, SEC));
  const pusat = [];
  let posisi = 0;
  const tulis = async buf => {
    posisi += buf.length;
    if (posisi > 0xfffffff0) throw new Error('Cadangan melebihi 4 GB.');
    if (res.destroyed) throw new Error('Unduhan dibatalkan.');
    if (!res.write(buf)) await new Promise(ok => { const lanjut = () => { res.off('drain', lanjut); res.off('close', lanjut); ok(); }; res.on('drain', lanjut); res.on('close', lanjut); });
  };
  for (const [file, nama] of files) {
    let data;
    try { data = fs.readFileSync(file); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }   // terhapus di tengah jalan
    const padat = zlib.deflateRawSync(data), n = Buffer.from(nama, 'utf8'), crc = crc32(data), awal = posisi;
    const lok = Buffer.alloc(30);
    lok.writeUInt32LE(0x04034b50, 0); lok.writeUInt16LE(20, 4); lok.writeUInt16LE(0x800, 6); lok.writeUInt16LE(8, 8);
    lok.writeUInt16LE(dosT, 10); lok.writeUInt16LE(dosD, 12); lok.writeUInt32LE(crc, 14); lok.writeUInt32LE(padat.length, 18); lok.writeUInt32LE(data.length, 22); lok.writeUInt16LE(n.length, 26);
    await tulis(Buffer.concat([lok, n, padat]));
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); lok.copy(c, 6, 4, 30); c.writeUInt32LE(awal, 42);
    pusat.push(Buffer.concat([c, n]));
  }
  const cd = Buffer.concat(pusat), akhir = Buffer.alloc(22);
  akhir.writeUInt32LE(0x06054b50, 0); akhir.writeUInt16LE(pusat.length, 8); akhir.writeUInt16LE(pusat.length, 10); akhir.writeUInt32LE(cd.length, 12); akhir.writeUInt32LE(posisi, 16);
  await tulis(Buffer.concat([cd, akhir]));
  res.end();
}

/* ====================================================================
 *  ROOM (memori): pemain, chat, posisi
 * ==================================================================== */
const live = new Map();   // slug -> Map(roomId -> room)
let playerSeq = 0;

function liveRoom(slug, id, create) {
  let m = live.get(slug);
  if (!m) { if (!create) return null; m = new Map(); live.set(slug, m); }
  let r = m.get(id);
  if (!r && create) { r = { slug, id, players: new Map(), chat: [], dirty: false }; m.set(id, r); }
  return r || null;
}
function roomCount(slug, id) { const r = liveRoom(slug, id); return r ? r.players.size : 0; }
function roomState(slug, def) {
  const n = roomCount(slug, def.id);
  return { id: def.id, name: def.name, n, min: def.min, max: def.max, active: n >= def.min, full: n >= def.max };
}
function pubPlayer(p) { return { id: p.id, name: p.name, look: p.look, scene: p.scene }; }
function sendRoom(room, obj, exceptId) {
  const s = JSON.stringify(obj);
  for (const p of room.players.values()) if (p.id !== exceptId && p.joined) p.ws.send(s);
}
function broadcastState(slug, id) {
  const room = liveRoom(slug, id), def = roomDef(slug, id);
  if (!room || !def) return;
  const inv = DB.invitations[slug];
  sendRoom(room, Object.assign({ t: 'state', chat: !!(inv && chatNow(inv)), voice: !!(inv && voiceNow(inv)), micAuto: !!(inv && inv.roomCfg.micAuto) }, roomState(slug, def)));
}
function pickRoom(slug, inv, wantId) {
  const defs = ensureRooms(slug);
  if (wantId) {
    const d = roomDef(slug, wantId);
    if (!d) return { err: 'notfound' };
    return roomCount(slug, d.id) >= d.max ? { err: 'full' } : { def: d };
  }
  for (const d of defs) if (roomCount(slug, d.id) < d.max) return { def: d };
  if (inv.roomCfg.autoCreate && defs.length < inv.roomCfg.maxRooms) {
    const d = { id: rid(3), name: nextRoomName(slug), min: inv.roomCfg.min, max: inv.roomCfg.max, auto: true };
    defs.push(d); save();
    return { def: d };
  }
  return { err: 'full' };
}
function releaseSeat(p) {
  const room = p.room, s = p.seat;
  p.seat = '';
  if (room && s && room.seats && room.seats.get(s) === p.id) { room.seats.delete(s); sendRoom(room, { t: 'seat', id: p.id, seat: '' }, p.id); }
}
function leaveRoom(p, silent) {
  const room = p.room;
  if (!room) return;
  releaseSeat(p);
  room.players.delete(p.id);
  p.room = null;
  const wasJoined = p.joined; p.joined = false;
  if (!silent && wasJoined) {
    sendRoom(room, { t: 'leave', id: p.id });
    broadcastState(room.slug, room.id);
  }
  if (!room.players.size) {
    const m = live.get(room.slug);
    if (m) { m.delete(room.id); if (!m.size) live.delete(room.slug); }
    const def = roomDef(room.slug, room.id);
    if (def && def.auto) {   // room otomatis dihapus bila kosong
      DB.rooms[room.slug] = DB.rooms[room.slug].filter(r => r.id !== def.id);
      if (!DB.rooms[room.slug].length) ensureRooms(room.slug);
      save();
    }
  }
}
function sysMsg(room, text) {
  const m = { id: 0, name: '', m: text, ts: now(), sys: 1 };
  room.chat.push(m); if (room.chat.length > CHAT_HISTORY) room.chat.shift();
  sendRoom(room, { t: 'chat', id: 0, name: '', m: text, ts: m.ts, sys: 1 });
}

function wsErr(ws, code, message) { ws.send(JSON.stringify({ t: 'err', code, m: message })); }

function onJoin(ws, msg) {
  const slug = String(msg.inv || '');
  const inv = getInv(slug);
  if (!inv) return wsErr(ws, 'notfound', 'Undangan tidak ditemukan.');
  if (!roomOpen(inv)) return wsErr(ws, 'disabled', 'Room tidak aktif untuk undangan ini saat ini.');
  if (ws.player) leaveRoom(ws.player);
  const picked = pickRoom(slug, inv, msg.room ? String(msg.room) : '');
  if (picked.err === 'notfound') return wsErr(ws, 'notfound', 'Room tidak ditemukan.');
  if (picked.err === 'full') return wsErr(ws, 'full', 'Semua room penuh. Coba lagi nanti.');
  const def = picked.def;
  const room = liveRoom(slug, def.id, true);
  const p = ws.player || { id: ++playerSeq, ws };
  Object.assign(p, {
    name: cleanText(msg.name, 40) || 'Tamu',
    look: num(msg.look, 0, 63, 0),
    scene: /^[a-z0-9_-]{1,20}$/i.test(String(msg.scene || '')) ? String(msg.scene) : 'x',
    x: 0, y: 0, z: 0, fx: 0, fz: 1, mv: 0, posT: 0, chatTokens: 3, chatT: now(), since: now(), room, joined: true
  });
  ws.player = p;
  if (!room.players.size) room.sig = flagSig(inv);
  room.players.set(p.id, p);
  ws.send(JSON.stringify({
    t: 'welcome', you: p.id, inv: slug, title: inv.title, chat: chatNow(inv), chatMax: inv.roomCfg.chatMax, voice: voiceNow(inv), micAuto: !!inv.roomCfg.micAuto, ice: (DB.settings.ice && DB.settings.ice.length) ? DB.settings.ice : undefined,
    room: roomState(slug, def),
    players: [...room.players.values()].filter(o => o.id !== p.id).map(pubPlayer),
    seats: room.seats ? [...room.seats.entries()] : [],
    history: room.chat.slice(-CHAT_HISTORY)
  }));
  sendRoom(room, { t: 'join', p: pubPlayer(p) }, p.id);
  broadcastState(slug, def.id);
  sysMsg(room, p.name + ' bergabung');
}

function onMessage(ws, str) {
  if (str.length > WS_MAX_PAYLOAD) return ws.terminate();
  const t = now();
  let msg; try { msg = JSON.parse(str); } catch (e) { return; }
  if (!msg || typeof msg !== 'object') return;
  if (msg.t === 'rtc') {   // sinyal WebRTC (obrolan suara): ember sendiri, karena satu tamu baru bisa mengirim puluhan offer/ICE sekaligus
    ws.rtcTok = Math.min(300, (ws.rtcTok == null ? 300 : ws.rtcTok) + (t - (ws.rtcT || t)) / 1000 * 80); ws.rtcT = t;
    if (--ws.rtcTok < 0) return;   // lewat batas: buang saja
  } else if (msg.t === 'va') {   // audio cadangan lewat server (bila sambungan P2P gagal): ember sendiri, sekitar 10 potongan per detik per pembicara
    ws.vaTok = Math.min(60, (ws.vaTok == null ? 60 : ws.vaTok) + (t - (ws.vaT || t)) / 1000 * 30); ws.vaT = t;
    if (--ws.vaTok < 0) return;
  } else {
    ws.bucket = Math.min(60, (ws.bucket == null ? 60 : ws.bucket) + (t - (ws.bucketT || t)) / 1000 * 30);
    ws.bucketT = t;
    if (--ws.bucket < 0) return ws.terminate();   // spam
  }
  const p = ws.player;
  switch (msg.t) {
    case 'rtc': {   // perantara sinyal antar-tamu dalam satu room; audio sendiri mengalir langsung antar peramban (P2P), tidak lewat server
      if (!p || !p.joined) return;
      const inv = DB.invitations[p.room.slug];
      if (!inv || !voiceNow(inv)) return;
      const to = p.room.players.get(Number(msg.to));
      if (!to || to === p || !to.joined || !msg.d || typeof msg.d !== 'object') return;
      to.ws.send(JSON.stringify({ t: 'rtc', from: p.id, d: msg.d }));
      return;
    }
    case 'va': {   // relay audio cadangan: potongan μ-law 16 kHz (base64) diteruskan hanya ke tamu yang tidak tersambung P2P dengan pengirim
      if (!p || !p.joined) return;
      const inv = DB.invitations[p.room.slug];
      if (!inv || !voiceNow(inv) || typeof msg.d !== 'string' || msg.d.length > 4400 || !Array.isArray(msg.to)) return;
      const out = JSON.stringify({ t: 'va', from: p.id, d: msg.d });
      for (const id of msg.to.slice(0, 12)) { const q = p.room.players.get(Number(id)); if (q && q !== p && q.joined) q.ws.send(out); }
      return;
    }
    case 'vox': {   // penanda "sedang bicara" lewat WebSocket: tetap muncul walau sambungan suara P2P belum tersambung
      if (!p || !p.joined) return;
      const inv = DB.invitations[p.room.slug];
      if (!inv || !voiceNow(inv)) return;
      const nowMs = Date.now();
      if (p.lastVox && nowMs - p.lastVox < 150) return;
      p.lastVox = nowMs;
      const out = JSON.stringify({ t: 'vox', from: p.id, on: !!msg.on });
      for (const q of p.room.players.values()) if (q !== p && q.joined) q.ws.send(out);
      return;
    }
    case 'join': return onJoin(ws, msg);
    case 'ping': return ws.send('{"t":"pong"}');
    case 'pos': {
      if (!p || !p.joined) return;
      if (t - p.posT < 40) return;
      p.posT = t;
      const room = p.room;
      const sc = String(msg.s || '');
      if (/^[a-z0-9_-]{1,20}$/i.test(sc) && sc !== p.scene) { releaseSeat(p); p.scene = sc; }
      const c = (v, lim) => { v = Number(v); return Number.isFinite(v) ? Math.round(Math.max(-lim, Math.min(lim, v)) * 100) / 100 : 0; };
      p.x = c(msg.x, 1000); p.y = c(msg.y, 200); p.z = c(msg.z, 1000);
      p.fx = c(msg.fx, 1); p.fz = c(msg.fz, 1); p.mv = msg.mv ? 1 : 0;
      room.dirty = true;
      return;
    }
    case 'chat': {
      if (!p || !p.joined) return;
      const inv = DB.invitations[p.room.slug], def = roomDef(p.room.slug, p.room.id);
      if (!inv || !def) return;
      if (!chatNow(inv)) return wsErr(ws, 'nochat', 'Chat tidak aktif untuk undangan ini saat ini.');
      if (p.room.players.size < def.min) return wsErr(ws, 'waiting', 'Room belum aktif. Menunggu tamu lain.');
      p.chatTokens = Math.min(3, p.chatTokens + (t - p.chatT) / 1000 / 1.0); p.chatT = t;
      if (p.chatTokens < 1) return wsErr(ws, 'slow', 'Pelan-pelan, jangan terlalu cepat mengirim pesan.');
      const text = cleanText(msg.m, inv.roomCfg.chatMax);
      if (!text) return;
      p.chatTokens -= 1;
      const m = { id: p.id, name: p.name, m: text, ts: t };
      p.room.chat.push(m); if (p.room.chat.length > CHAT_HISTORY) p.room.chat.shift();
      sendRoom(p.room, { t: 'chat', id: p.id, name: p.name, m: text, ts: t });
      return;
    }
    case 'wave': {
      if (!p || !p.joined) return;
      const def = roomDef(p.room.slug, p.room.id);
      if (def && p.room.players.size >= def.min) sendRoom(p.room, { t: 'wave', id: p.id }, p.id);
      return;
    }
    case 'sit': {   // satu kursi hanya boleh diduduki satu tamu
      if (!p || !p.joined) return;
      const seat = String(msg.seat || '');
      if (!/^[a-z0-9_-]{1,12}:[a-z0-9_:-]{1,24}$/i.test(seat) || seat.split(':')[0] !== p.scene) return;
      const room = p.room; room.seats = room.seats || new Map();
      const cur = room.seats.get(seat);
      if (cur && cur !== p.id && room.players.has(cur)) return ws.send(JSON.stringify({ t: 'sitno', seat, by: cur }));
      releaseSeat(p); room.seats.set(seat, p.id); p.seat = seat;
      sendRoom(room, { t: 'seat', id: p.id, seat }, p.id);
      return;
    }
    case 'stand': if (p && p.joined) releaseSeat(p); return;
    case 'leave': if (p) leaveRoom(p); return;
  }
}
function onClose(ws) {
  if (ws.player) { const p = ws.player; ws.player = null; leaveRoom(p); }
}

setInterval(() => {
  for (const m of live.values()) for (const room of m.values()) {
    if (!room.dirty) continue;
    room.dirty = false;
    const def = roomDef(room.slug, room.id);
    if (!def || room.players.size < def.min || room.players.size < 2) continue;
    const byScene = new Map();
    for (const p of room.players.values()) { let a = byScene.get(p.scene); if (!a) byScene.set(p.scene, a = []); a.push(p); }
    for (const [scene, list] of byScene) {
      if (list.length < 2) continue;
      const msg = JSON.stringify({ t: 'snap', s: scene, p: list.map(p => [p.id, p.x, p.y, p.z, p.fx, p.fz, p.mv]) });
      for (const p of list) p.ws.send(msg);
    }
  }
}, TICK_MS);

/* masa aktif berjalan terus: tutup room atau matikan/nyalakan chat tepat waktu untuk tamu yang sedang online */
function syncInvite(slug) {
  const m = live.get(slug), inv = DB.invitations[slug];
  if (!m || !inv) return;
  for (const [id, room] of [...m]) {
    if (!roomOpen(inv)) { closeRoomPlayers(slug, id, 'disabled', 'Waktu bertemu di undangan ini sudah ditutup.'); continue; }
    const sig = flagSig(inv);
    if (room.sig !== sig) { room.sig = sig; broadcastState(slug, id); }
  }
}
setInterval(() => { for (const slug of [...live.keys()]) syncInvite(slug); }, 2000);

/* ====================================================================
 *  WEBSOCKET (implementasi minimal, RFC 6455)
 * ==================================================================== */
function wsFrame(op, payload) {
  const len = payload.length;
  let h;
  if (len < 126) h = Buffer.from([0x80 | op, len]);
  else if (len < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(len, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeUInt32BE(0, 2); h.writeUInt32BE(len, 6); }
  return Buffer.concat([h, payload]);
}
const allSockets = new Set();
const connPerIp = new Map();
function clientIp(req) {
  if (TRUST_PROXY) { const f = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim(); if (f) return f; }
  return String(req.socket.remoteAddress || '?');
}
function acceptWebSocket(req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const ip = clientIp(req);
  const c = connPerIp.get(ip) || 0;
  if (c >= MAX_CONN_PER_IP) { socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
  connPerIp.set(ip, c + 1);
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  socket.setTimeout(0);

  const ws = {
    socket, closed: false, alive: true, player: null, buf: Buffer.alloc(0), frag: [], fragOp: 0,
    send(str) {
      if (ws.closed) return;
      if (socket.writableLength > 1024 * 1024) { ws.terminate(); return; }
      socket.write(wsFrame(1, Buffer.from(str)));
    },
    terminate() { if (ws.closed) return; ws.closed = true; try { socket.destroy(); } catch (e) { } finish(); },
    close() { if (ws.closed) return; try { socket.write(wsFrame(8, Buffer.alloc(0))); socket.end(); } catch (e) { } ws.closed = true; finish(); }
  };
  let finished = false;
  function finish() {
    if (finished) return; finished = true;
    allSockets.delete(ws);
    const n = (connPerIp.get(ip) || 1) - 1; if (n <= 0) connPerIp.delete(ip); else connPerIp.set(ip, n);
    onClose(ws);
  }
  ws.kick = (code, text) => { ws.send(JSON.stringify({ t: 'kicked', code, m: text })); setTimeout(() => ws.close(), 50); };
  allSockets.add(ws);
  // wajib join dalam 10 detik
  const joinTimer = setTimeout(() => { if (!ws.player) ws.terminate(); }, 10000);
  socket.on('data', chunk => {
    ws.buf = ws.buf.length ? Buffer.concat([ws.buf, chunk]) : chunk;
    if (ws.buf.length > WS_MAX_PAYLOAD * 8) return ws.terminate();
    for (;;) {
      const b = ws.buf;
      if (b.length < 2) break;
      const fin = !!(b[0] & 0x80), op = b[0] & 0x0f, masked = !!(b[1] & 0x80);
      let len = b[1] & 0x7f, off = 2;
      if (len === 126) { if (b.length < 4) break; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) break; if (b.readUInt32BE(2) !== 0) return ws.terminate(); len = b.readUInt32BE(6); off = 10; }
      if (len > WS_MAX_PAYLOAD || !masked) return ws.terminate();
      if (b.length < off + 4 + len) break;
      const mask = b.subarray(off, off + 4);
      const payload = Buffer.from(b.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < len; i++) payload[i] ^= mask[i & 3];
      ws.buf = b.subarray(off + 4 + len);
      if (op === 8) { ws.close(); return; }
      if (op === 9) { if (!ws.closed) socket.write(wsFrame(10, payload)); continue; }
      if (op === 10) { ws.alive = true; continue; }
      if (op === 1 || op === 2) { ws.fragOp = op; ws.frag = [payload]; }
      else if (op === 0) ws.frag.push(payload);
      else continue;
      if (fin) {
        const full = Buffer.concat(ws.frag); ws.frag = [];
        if (ws.fragOp === 1) { try { onMessage(ws, full.toString('utf8')); } catch (e) { console.error('ws error:', e); } }
      }
    }
  });
  socket.on('close', () => { clearTimeout(joinTimer); ws.closed = true; finish(); });
  socket.on('error', () => { });
}
setInterval(() => {
  for (const ws of allSockets) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    try { ws.socket.write(wsFrame(9, Buffer.alloc(0))); } catch (e) { }
  }
}, 20000);

/* ====================================================================
 *  SESI ADMIN
 * ==================================================================== */
const sessions = new Map();   // token -> expiry
const SESSION_MS = 12 * 3600 * 1000;
const loginFails = new Map(); // ip -> {n, until}
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(c => { const i = c.indexOf('='); if (i > 0) out[c.slice(0, i).trim()] = c.slice(i + 1).trim(); });
  return out;
}
function authOf(req) {
  const tok = parseCookies(req).sid;
  const exp = tok && sessions.get(tok);
  if (!exp) return null;
  if (exp < now()) { sessions.delete(tok); return null; }
  return tok;
}
setInterval(() => { const t = now(); for (const [k, v] of sessions) if (v < t) sessions.delete(k); for (const [k, v] of loginFails) if (v.until < t) loginFails.delete(k); }, 60000);

/* sesi pemilik undangan: cookie terpisah (uid), sehingga admin dan pemilik bisa masuk di peramban yang sama */
const userSessions = new Map();   // token -> {slug, hash, exp}
function userOf(req) {
  const tok = parseCookies(req).uid;
  const s = tok && userSessions.get(tok);
  if (!s) return null;
  const inv = DB.invitations[s.slug];
  // gugur bila kedaluwarsa, undangan dihapus, atau akunnya diganti
  if (s.exp < now() || !inv || !inv.akun || inv.akun.hash !== s.hash) { userSessions.delete(tok); return null; }
  return { tok, slug: s.slug };
}
setInterval(() => { const t = now(); for (const [k, v] of userSessions) if (v.exp < t) userSessions.delete(k); }, 60000);

/* ====================================================================
 *  HTTP: util
 * ==================================================================== */
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
function json(res, code, obj, extra) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) }, SEC, extra));
  res.end(body);
}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const cl = parseInt(req.headers['content-length'], 10);
    if (cl > limit) { req.resume(); return reject(httpErr(413, 'Ukuran file melebihi batas ' + Math.round(limit / 1048576) + ' MB.')); }
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { req.destroy(); reject(httpErr(413, 'Ukuran file melebihi batas.')); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req) {
  const b = await readBody(req, 1024 * 1024);
  if (!b.length) return {};
  try { const j = JSON.parse(b.toString('utf8')); return j && typeof j === 'object' ? j : {}; } catch (e) { throw httpErr(400, 'JSON tidak valid.'); }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf'
};
const GZ = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.xml']);
const gzCache = new Map(); let gzBytes = 0;
const ADMIN_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

function sendFile(req, res, file, st, extraHeaders) {
  const ext = path.extname(file).toLowerCase();
  const etag = 'W/"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + '"';
  const heavy = /\.(png|jpe?g|webp|gif|woff2?|ttf|mp3|m4a|ogg|wav|mp4|webm)$/.test(ext);
  const h = Object.assign({
    'Content-Type': MIME[ext] || 'application/octet-stream', 'ETag': etag,
    'Cache-Control': heavy ? 'public, max-age=86400' : 'no-cache', 'Vary': 'Accept-Encoding'
  }, SEC, extraHeaders);
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, h); return res.end(); }
  const wantGz = GZ.has(ext) && st.size > 1024 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  if (wantGz) {
    const key = file + '|' + etag;
    let buf = gzCache.get(key);
    if (!buf) {
      buf = zlib.gzipSync(fs.readFileSync(file), { level: 6 });
      if (gzBytes + buf.length > 64 * 1024 * 1024) { gzCache.clear(); gzBytes = 0; }
      gzCache.set(key, buf); gzBytes += buf.length;
    }
    h['Content-Encoding'] = 'gzip'; h['Content-Length'] = buf.length;
    res.writeHead(200, h);
    return res.end(req.method === 'HEAD' ? undefined : buf);
  }
  /* Range: perlu untuk audio/video di Safari/iOS dan untuk memajukan lagu */
  if (/^\.(mp3|m4a|ogg|wav|mp4|webm)$/.test(ext)) {
    h['Accept-Ranges'] = 'bytes';
    const mr = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
    if (mr && (mr[1] || mr[2]) && st.size > 0) {
      let a = mr[1] ? parseInt(mr[1], 10) : Math.max(0, st.size - parseInt(mr[2], 10)), b = mr[1] && mr[2] ? parseInt(mr[2], 10) : st.size - 1;
      b = Math.min(b, st.size - 1);
      if (a > b || a >= st.size) { res.writeHead(416, Object.assign({}, h, { 'Content-Range': 'bytes */' + st.size })); return res.end(); }
      h['Content-Range'] = 'bytes ' + a + '-' + b + '/' + st.size; h['Content-Length'] = b - a + 1;
      res.writeHead(206, h);
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
    }
  }
  h['Content-Length'] = st.size;
  res.writeHead(200, h);
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

/* peta URL -> berkas. Hanya folder yang diizinkan yang bisa diakses. */
function staticTarget(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch (e) { return null; }
  if (p.includes('\0') || p.includes('\\')) return null;
  const segs = p.split('/').filter(Boolean);
  if (segs.some(s => s === '..' || s.startsWith('.') || /[. ]$/.test(s))) return null;
  let base, rest;
  if (!segs.length) return { file: path.join(ROOT, 'index.html') };
  if (segs.length === 1 && segs[0] === 'index.html') return { file: path.join(ROOT, 'index.html') };
  if (segs.length === 1 && (segs[0] === 'admin' || segs[0] === 'edit')) return { file: path.join(ROOT, 'admin.html'), admin: true };
  if (segs[0] === 'templates') { base = TEMPLATES_DIR; rest = segs.slice(1); }
  else if (segs[0] === 'undangan') { base = INVITES_DIR; rest = segs.slice(1); }
  else if (segs[0] === 'assets') { base = path.join(ROOT, 'assets'); rest = segs.slice(1); }
  else return null;
  const file = path.resolve(base, ...rest);
  if (file !== base && !file.startsWith(base + path.sep)) return null;
  return { file, base, trailing: p.endsWith('/'), isRoot: !rest.length };
}
function serveStatic(req, res, u) {
  const asli = u.pathname, sub = slugHost(req);
  // di <slug>.domain: semua alamat selain aset bersama berarti isi folder undangan itu
  if (sub && !asli.startsWith('/assets/') && !asli.startsWith('/templates/') && !asli.startsWith('/undangan/' + sub + '/')) u.pathname = '/undangan/' + sub + asli;
  const t = staticTarget(u.pathname);
  if (!t) return notFound(res);
  if (t.base === INVITES_DIR && !t.isRoot) {
    const slug = path.relative(INVITES_DIR, t.file).split(path.sep)[0].toLowerCase();
    const inv = DB.invitations[slug], status = inv ? statusJadwal(inv, 'aktif') : 'aktif';
    // admin dan pemilik tetap bisa membuka untuk memeriksa undangan di luar masa aktif
    if (status !== 'aktif' && !authOf(req) && (userOf(req) || {}).slug !== slug) return tidakAktif(res, inv, status);
  }
  let st;
  try { st = fs.statSync(t.file); } catch (e) { return notFound(res); }
  if (st.isDirectory()) {
    if (!t.trailing) { res.writeHead(301, { Location: asli + '/' + u.search }); return res.end(); }
    const idx = path.join(t.file, 'index.html');
    if (!isFile(idx)) return notFound(res);
    if (t.base === INVITES_DIR && path.dirname(t.file) === INVITES_DIR) return sendInvite(req, res, idx);
    return sendFile(req, res, idx, fs.statSync(idx));
  }
  if (t.base === INVITES_DIR && path.basename(t.file) === 'index.html' && path.dirname(path.dirname(t.file)) === INVITES_DIR) return sendInvite(req, res, t.file);
  if (sub && t.file === path.join(INVITES_DIR, sub, 'config.js')) return sendConfigSub(req, res, t.file, sub);
  return sendFile(req, res, t.file, st, t.admin ? { 'Content-Security-Policy': ADMIN_CSP, 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store' } : null);
}
/* config.js di alamat <slug>.domain: jalur tidak lagi memuat slug, jadi diberitahukan di sini (room & suara memakainya).
   Tautan promo relatif diarahkan ke domain utama, bukan kembali ke undangan ini. */
function sendConfigSub(req, res, file, slug) {
  const utama = (lokal(alamatCfg().domain) ? 'http://' : 'https://') + alamatCfg().domain;
  const buf = Buffer.concat([fs.readFileSync(file), Buffer.from('\n;(function(u){if(!u)return;u.multi=Object.assign({},u.multi,{slug:' + JSON.stringify(slug) + '});' +
    'var k=u.iklan;if(k&&!/^https?:/i.test(k.link||""))k.link=' + JSON.stringify(utama) + '+(k.link||"/");})(window.UNDANGAN);\n')]);
  res.writeHead(200, Object.assign({ 'Content-Type': MIME['.js'], 'Cache-Control': 'no-cache', 'Content-Length': buf.length }, SEC));
  res.end(req.method === 'HEAD' ? undefined : buf);
}
/* halaman utama undangan: sisipkan pencatat pengunjung (berlaku juga untuk undangan lama dan unggahan ZIP) */
function sendInvite(req, res, file) {
  let html = fs.readFileSync(file, 'latin1');   // latin1: byte asli tidak berubah, apa pun pengodeannya
  const slug = path.basename(path.dirname(file));
  // baca.js: undangan yang dibuat sebelum fitur "teks dibacakan" belum memuatnya sendiri
  const tag = (html.includes('assets/baca.js') ? '' : '<script src="/assets/baca.js" defer></script>') + '<script src="/assets/catat.js" data-slug="' + (/^[a-z0-9._-]+$/i.test(slug) ? slug : '') + '" defer></script>', i = html.toLowerCase().lastIndexOf('</body>');
  html = i < 0 ? html + tag : html.slice(0, i) + tag + html.slice(i);
  let buf = Buffer.from(html, 'latin1');
  const h = Object.assign({ 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', 'Vary': 'Accept-Encoding' }, SEC);
  if (/\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) { buf = zlib.gzipSync(buf); h['Content-Encoding'] = 'gzip'; }
  h['Content-Length'] = buf.length;
  res.writeHead(200, h);
  res.end(req.method === 'HEAD' ? undefined : buf);
}
function notFound(res) {
  const body = '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>404</title><body style="font:16px system-ui;background:#fbf6ec;color:#2b2233;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><div><h1 style="margin:0 0 8px">404</h1><p>Halaman tidak ditemukan.</p><p><a href="/">Kembali ke beranda</a></p></div>';
  res.writeHead(404, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, SEC));
  res.end(body);
}

function tidakAktif(res, inv, status) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const at = status === 'belum' ? inv.jadwal.aktif.dari : inv.jadwal.aktif.sampai;
  const head = status === 'belum' ? 'Undangan belum dibuka' : 'Masa undangan sudah berakhir';
  const body = '<!doctype html><html lang="id"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>' + head + '</title>' +
    '<body style="font:16px system-ui;background:#fbf6ec;color:#2b2233;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><div style="padding:24px"><h1 style="margin:0 0 8px;font-size:22px">' + head + '</h1>' +
    '<p>' + esc(inv.title) + '</p><p>' + (status === 'belum' ? 'Dibuka pada ' : 'Berakhir pada ') + '<b id=t></b></p></div>' +
    '<script>document.getElementById("t").textContent=new Date(' + Number(at) + ').toLocaleString("id-ID",{dateStyle:"full",timeStyle:"short"})</script>';
  res.writeHead(403, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, SEC));
  res.end(body);
}

/* ====================================================================
 *  API PUBLIK
 * ==================================================================== */
function invPublic(inv) {
  return { slug: inv.slug, title: inv.title, template: inv.template, url: invUrl(inv) };
}
function apiPublic(req, res, u) {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (req.method !== 'GET') return json(res, 405, { ok: false, error: 'Method not allowed' }, CORS);
  const p = u.pathname;
  if (p === '/api/health') return json(res, 200, { ok: true, time: now() }, CORS);
  if (p === '/api/katalog') {
    adoptFolders();
    const templates = listTemplates().map(t => ({ id: t.id, name: t.name, description: t.description, category: t.category, demo: t.demo, preview: t.preview }));
    const contoh = Object.values(DB.invitations).filter(i => i.showOnLanding && !i.demo && getInv(i.slug) && terbuka(i, 'aktif')).map(invPublic);
    return json(res, 200, { ok: true, whatsapp: DB.settings.whatsapp, templates, contoh }, CORS);
  }
  const m = p.match(/^\/api\/rooms\/([a-z0-9-]+)$/);
  if (m) {
    const inv = getInv(m[1]);
    if (!inv) return json(res, 404, { ok: false, error: 'Undangan tidak ditemukan.' }, CORS);
    const c = inv.roomCfg;
    const open = roomOpen(inv);
    const rooms = open ? ensureRooms(inv.slug).map(d => roomState(inv.slug, d)) : [];
    // bila room baru akan dibuka, beri tahu berapa lama lagi agar tamu yang sudah membuka undangan ikut tersambung
    let mulaiDalam;
    if (!open && c.enabled && !inv.demo && inv.jadwal) {
      const start = Math.max(inv.jadwal.aktif.dari || 0, inv.jadwal.temu.dari || 0);
      if (start > now() && statusJadwal(inv, 'aktif', start) === 'aktif' && statusJadwal(inv, 'temu', start) === 'aktif') mulaiDalam = start - now();
    }
    return json(res, 200, { ok: true, slug: inv.slug, title: inv.title, enabled: open, mulaiDalam, chat: chatNow(inv), chatMax: c.chatMax, voice: voiceNow(inv), rooms }, CORS);
  }
  return json(res, 404, { ok: false, error: 'Endpoint tidak ditemukan.' }, CORS);
}

/* ====================================================================
 *  API ADMIN
 * ==================================================================== */
function invAdmin(inv) {
  const rooms = (DB.rooms[inv.slug] || []);
  let players = 0; for (const d of rooms) players += roomCount(inv.slug, d.id);
  const dir = inv.demo ? templateDir(inv.template) : inviteDir(inv.slug);
  return {
    slug: inv.slug, title: inv.title, template: inv.template, demo: !!inv.demo, url: invUrl(inv), link: invLink(inv), created: inv.created,
    showOnLanding: !!inv.showOnLanding, roomCfg: inv.roomCfg, hasConfig: !!(dir && isFile(path.join(dir, 'config.js'))),
    liveRooms: rooms.length, livePlayers: players,
    jadwal: inv.demo ? null : normJadwal(null, inv.jadwal), status: statusJadwal(inv, 'aktif'), user: inv.akun ? inv.akun.user : ''
  };
}
function roomAdmin(slug, d) {
  const room = liveRoom(slug, d.id);
  return Object.assign(roomState(slug, d), {
    auto: !!d.auto,
    players: room ? [...room.players.values()].map(p => ({ id: p.id, name: p.name, scene: p.scene, since: p.since })) : []
  });
}
function mustInv(slug) { const inv = getInv(slug); if (!inv) throw httpErr(404, 'Undangan tidak ditemukan.'); return inv; }
function mustDef(slug, id) { const d = roomDef(slug, id); if (!d) throw httpErr(404, 'Room tidak ditemukan.'); return d; }
function closeRoomPlayers(slug, id, code, text) {
  const room = liveRoom(slug, id);
  if (!room) return;
  for (const p of [...room.players.values()]) {
    const ws = p.ws;
    leaveRoom(p, true);
    ws.send(JSON.stringify({ t: 'closed', code, m: text }));
  }
}
function validateRoomInput(b, curMin, curMax) {
  const max = b.max != null ? num(b.max, 1, ROOM_LIMIT, NaN) : curMax;
  const min = b.min != null ? num(b.min, 1, ROOM_LIMIT, NaN) : curMin;
  if (!Number.isFinite(max) || !Number.isFinite(min)) throw httpErr(400, 'Minimal dan maksimal harus berupa angka.');
  if (min > max) throw httpErr(400, 'Minimal tidak boleh lebih besar dari maksimal.');
  return { min, max };
}
function removeInvitation(inv) {
  for (const d of [...(DB.rooms[inv.slug] || [])]) closeRoomPlayers(inv.slug, d.id, 'deleted', 'Undangan dihapus.');
  delete DB.rooms[inv.slug];
  delete DB.invitations[inv.slug];
  hadirHapus(inv.slug);
  kirimanHapus('rsvp', inv.slug); kirimanHapus('ucapan', inv.slug);
  save();
}

/* data yang disimpan pemilik undangan tidak boleh menyuntik HTML/skrip (satu origin dengan admin),
   dan pengaturan server/promo (multi, promo) tetap milik admin: multi.slug bisa dipakai menghindari masa aktif */
function ownerData(data, old) {
  const bersih = (v, depth) => {
    if (depth > 8) throw httpErr(400, 'Data terlalu dalam.');
    if (typeof v === 'string') {
      const t = v.replace(/[<>]/g, '');
      return /^(javascript|data|vbscript):/i.test(t.replace(/[\u0000-\u0020]/g, '')) ? '' : t;
    }
    if (Array.isArray(v)) return v.map(x => bersih(x, depth + 1));
    if (v && typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v)) if (k !== '__proto__') o[k.replace(/[<>]/g, '')] = bersih(v[k], depth + 1);
      return o;
    }
    return v;
  };
  const out = bersih(data, 0);
  for (const k of ['multi', 'promo']) { if (old && old[k] !== undefined) out[k] = old[k]; else delete out[k]; }
  return out;
}

/* rute satu undangan, dipakai admin dan pemilik (owner = true). Mengembalikan true bila sudah dijawab. */
async function apiInvite(req, res, u, p, owner) {
  const method = req.method;
  const done = () => true;
  let m;
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)$/))) {
    const slug = m[1];
    if (method === 'PUT') {
      const inv = mustInv(slug), b = await readJson(req);
      if (owner && (b.jadwal !== undefined || b.akun !== undefined || b.showOnLanding !== undefined)) throw httpErr(403, 'Bagian ini hanya bisa diubah admin.');
      // validasi semuanya dulu, baru diterapkan
      const jadwal = b.jadwal !== undefined && !inv.demo ? normJadwal(b.jadwal, inv.jadwal) : null;
      const akun = b.akun !== undefined && !inv.demo ? makeAkun(b.akun, slug, inv.akun) : null;
      if (b.roomCfg) validateRoomInput(b.roomCfg, inv.roomCfg.min, inv.roomCfg.max);
      if (jadwal) inv.jadwal = jadwal;
      if (akun) inv.akun = akun;
      if (b.title != null) inv.title = cleanText(b.title, 80) || inv.title;
      if (b.showOnLanding != null && !inv.demo) inv.showOnLanding = !!b.showOnLanding;
      if (b.roomCfg) {
        const cur = inv.roomCfg;
        inv.roomCfg = normRoomCfg(b.roomCfg, cur);
        if (b.applyToRooms) {
          for (const d of DB.rooms[slug] || []) { d.min = inv.roomCfg.min; d.max = inv.roomCfg.max; }
        }
        if (!inv.roomCfg.enabled) for (const d of DB.rooms[slug] || []) closeRoomPlayers(slug, d.id, 'disabled', 'Room dinonaktifkan oleh admin.');
        for (const d of DB.rooms[slug] || []) broadcastState(slug, d.id);
      }
      save();
      syncInvite(slug);
      return done(json(res, 200, { ok: true, invitation: invAdmin(inv) }));
    }
    if (method === 'DELETE') {
      if (owner) throw httpErr(403, 'Undangan hanya bisa dihapus admin.');
      const inv = mustInv(slug);
      if (inv.demo) throw httpErr(400, 'Demo template tidak bisa dihapus dari sini. Hapus lewat tab Template.');
      removeInvitation(inv);
      rmrf(inviteDir(slug));
      return done(json(res, 200, { ok: true }));
    }
  }
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/data$/))) {
    const inv = mustInv(m[1]);
    const dir = inv.demo ? templateDir(inv.template) : inviteDir(inv.slug);
    if (method === 'GET') return done(json(res, 200, { ok: true, editable: !inv.demo, data: readConfigFile(dir) }));
    if (method === 'PUT') {
      if (inv.demo) throw httpErr(400, 'Data template demo tidak diubah dari sini.');
      const b = await readJson(req);
      if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw httpErr(400, 'Data tidak valid.');
      const data = owner ? ownerData(b.data, readConfigFile(dir)) : b.data;
      const js = configJs(data, inv.title);
      if (Buffer.byteLength(js) > 400 * 1024) throw httpErr(413, 'Data undangan terlalu besar.');
      fs.writeFileSync(path.join(dir, 'config.js'), js);
      return done(json(res, 200, { ok: true }));
    }
  }

  /* ---------- sprite karakter unggahan: undangan/<slug>/assets/karakter/<nama>.<png|jpg|webp> ---------- */
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/assets$/))) {
    const inv = mustInv(m[1]);
    if (inv.demo) throw httpErr(400, 'Undangan demo tidak bisa diunggahi berkas. Buat undangan dari template dulu.');
    const key = String(u.searchParams.get('name') || '').toLowerCase();
    if (!/^[a-z0-9]{1,24}$/.test(key)) throw httpErr(400, 'Nama berkas tidak valid.');
    const dir = path.join(inviteDir(inv.slug), 'assets', 'karakter');
    const clear = () => ['png', 'jpg', 'webp'].forEach(x => { try { fs.unlinkSync(path.join(dir, key + '.' + x)); } catch (e) { } });
    if (method === 'DELETE') { clear(); return done(json(res, 200, { ok: true })); }
    if (method === 'POST') {
      const buf = await readBody(req, MAX_SPRITE);
      let ext = null;
      if (buf.length > 24 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
        ext = 'png';
        if (buf.readUInt32BE(16) > 4096 || buf.readUInt32BE(20) > 4096) throw httpErr(400, 'Ukuran gambar maksimal 4096 x 4096 piksel.');
      } else if (buf.length > 16 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') ext = 'webp';
      else if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ext = 'jpg';
      if (!ext) throw httpErr(400, 'Hanya gambar PNG, WebP, atau JPEG yang diterima.');
      fs.mkdirSync(dir, { recursive: true });
      clear();
      if (owner && fs.readdirSync(dir).length >= 80) throw httpErr(400, 'Terlalu banyak sprite unggahan. Hapus yang tidak dipakai.');
      fs.writeFileSync(path.join(dir, key + '.' + ext), buf);
      return done(json(res, 200, { ok: true, path: 'assets/karakter/' + key + '.' + ext + '?v=' + Date.now().toString().slice(-10), bytes: buf.length }));
    }
  }

  /* ---------- audio speaker unggahan: undangan/<slug>/assets/audio/musik.<mp3|m4a|ogg|wav> ---------- */
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/audio$/))) {
    const inv = mustInv(m[1]);
    if (inv.demo) throw httpErr(400, 'Undangan demo tidak bisa diunggahi berkas. Buat undangan dari template dulu.');
    const dir = path.join(inviteDir(inv.slug), 'assets', 'audio');
    const clear = () => ['mp3', 'm4a', 'ogg', 'wav'].forEach(x => { try { fs.unlinkSync(path.join(dir, 'musik.' + x)); } catch (e) { } });
    if (method === 'DELETE') { clear(); return done(json(res, 200, { ok: true })); }
    if (method === 'POST') {
      const buf = await readBody(req, MAX_AUDIO);
      let ext = null;
      if (buf.length > 16 && buf.slice(0, 3).toString('latin1') === 'ID3') ext = 'mp3';
      else if (buf.length > 4 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) ext = 'mp3';
      else if (buf.length > 16 && buf.slice(0, 4).toString('latin1') === 'OggS') ext = 'ogg';
      else if (buf.length > 16 && buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WAVE') ext = 'wav';
      else if (buf.length > 16 && buf.slice(4, 8).toString('latin1') === 'ftyp') ext = 'm4a';
      if (!ext) throw httpErr(400, 'Hanya audio MP3, M4A, OGG, atau WAV yang diterima.');
      fs.mkdirSync(dir, { recursive: true });
      clear();
      fs.writeFileSync(path.join(dir, 'musik.' + ext), buf);
      return done(json(res, 200, { ok: true, path: 'assets/audio/musik.' + ext + '?v=' + Date.now().toString().slice(-10), bytes: buf.length }));
    }
  }

  /* ---------- daftar pengunjung ---------- */
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/hadir$/))) {
    const inv = mustInv(m[1]);
    if (method === 'GET') return done(json(res, 200, { ok: true, max: HADIR_MAX, hadir: hadirList(inv.slug).slice().sort((a, b) => b.akhir - a.akhir) }));
    if (method === 'DELETE') { hadirHapus(inv.slug); return done(json(res, 200, { ok: true })); }
  }

  /* ---------- RSVP dan buku tamu ---------- */
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/(rsvp|ucapan)$/))) {
    const inv = mustInv(m[1]), jenis = m[2];
    if (method === 'GET') return done(json(res, 200, { ok: true, daftar: kirimanList(jenis, inv.slug).slice().reverse().map(({ id, ip, ...x }) => x) }));
    if (method === 'DELETE') {
      const kunci = u.searchParams.get('kunci');
      if (!kunci) kirimanHapus(jenis, inv.slug);
      else {
        const list = kirimanList(jenis, inv.slug), i = list.findIndex(x => x.kunci === kunci);
        if (i >= 0) { list.splice(i, 1); kirimanSimpan(jenis, inv.slug); }
      }
      return done(json(res, 200, { ok: true }));
    }
  }

  /* ---------- room ---------- */
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/rooms$/))) {
    const inv = mustInv(m[1]);
    if (method === 'GET') return done(json(res, 200, { ok: true, roomCfg: inv.roomCfg, rooms: ensureRooms(inv.slug).map(d => roomAdmin(inv.slug, d)) }));
    if (method === 'POST') {
      const b = await readJson(req);
      const list = ensureRooms(inv.slug);
      if (list.length >= 100) throw httpErr(400, 'Terlalu banyak room.');
      const { min, max } = validateRoomInput(b, inv.roomCfg.min, inv.roomCfg.max);
      const d = { id: rid(3), name: cleanText(b.name, 40) || nextRoomName(inv.slug), min, max };
      list.push(d); save();
      return done(json(res, 200, { ok: true, room: roomAdmin(inv.slug, d) }));
    }
  }
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/rooms\/([a-f0-9]{6})$/))) {
    const inv = mustInv(m[1]), d = mustDef(inv.slug, m[2]);
    if (method === 'PUT') {
      const b = await readJson(req);
      const { min, max } = validateRoomInput(b, d.min, d.max);
      d.min = min; d.max = max;
      if (b.name != null) d.name = cleanText(b.name, 40) || d.name;
      d.auto = false;
      save(); broadcastState(inv.slug, d.id);
      return done(json(res, 200, { ok: true, room: roomAdmin(inv.slug, d) }));
    }
    if (method === 'DELETE') {
      closeRoomPlayers(inv.slug, d.id, 'closed', 'Room ditutup oleh admin. Kamu dipindahkan ke room lain.');
      DB.rooms[inv.slug] = DB.rooms[inv.slug].filter(r => r.id !== d.id);
      ensureRooms(inv.slug); save();
      return done(json(res, 200, { ok: true }));
    }
  }
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)\/rooms\/([a-f0-9]{6})\/kick$/)) && method === 'POST') {
    const inv = mustInv(m[1]), d = mustDef(inv.slug, m[2]);
    const b = await readJson(req);
    const room = liveRoom(inv.slug, d.id);
    const pl = room && room.players.get(Number(b.player));
    if (!pl) throw httpErr(404, 'Tamu tidak ada di room ini.');
    pl.ws.kick('kicked', 'Kamu dikeluarkan dari room oleh admin.');
    return done(json(res, 200, { ok: true }));
  }

  return false;
}

/* ---------- API pemilik undangan: hanya undangannya sendiri ---------- */
async function apiUser(req, res, u) {
  const p = u.pathname.slice('/api/user'.length) || '/';
  const method = req.method;
  const ip = clientIp(req);
  const flags = '; HttpOnly; SameSite=Strict; Path=/';
  const secure = req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  if (method !== 'GET' && req.headers['x-admin'] !== '1') throw httpErr(403, 'Permintaan ditolak.');

  if (p === '/login' && method === 'POST') {
    const b = await readJson(req);
    const user = String(b.user || '').trim().toLowerCase().slice(0, 40);
    const key = 'u|' + ip + '|' + user;
    const f = loginFails.get(key);
    if (f && f.n >= 5 && f.until > now()) throw httpErr(429, 'Terlalu banyak percobaan. Coba lagi sebentar lagi.');
    const slug = slugByUser(user);
    const akun = slug && DB.invitations[slug].akun;
    const hash = hashPw(String(b.password || ''), akun ? akun.salt : 'x');
    if (!akun || !sameHex(hash, akun.hash)) {
      const x = loginFails.get(key) || { n: 0, until: 0 };
      x.n++; x.until = now() + 60000; loginFails.set(key, x);
      await new Promise(r => setTimeout(r, 400));
      throw httpErr(401, 'Username atau password salah.');
    }
    loginFails.delete(key);
    const tok = rid(24); userSessions.set(tok, { slug, hash: akun.hash, exp: now() + SESSION_MS });
    return json(res, 200, { ok: true }, { 'Set-Cookie': 'uid=' + tok + flags + '; Max-Age=' + (SESSION_MS / 1000) + secure });
  }

  const sesi = userOf(req);
  if (!sesi) throw httpErr(401, 'Belum masuk.');
  const inv = mustInv(sesi.slug);

  if (p === '/logout' && method === 'POST') { userSessions.delete(sesi.tok); return json(res, 200, { ok: true }, { 'Set-Cookie': 'uid=' + flags + '; Max-Age=0' }); }
  if (p === '/me' && method === 'GET') return json(res, 200, { ok: true, user: inv.akun.user, slug: inv.slug });
  if (p === '/password' && method === 'POST') {
    const b = await readJson(req);
    if (!sameHex(hashPw(b.old || '', inv.akun.salt), inv.akun.hash)) throw httpErr(400, 'Password lama salah.');
    if (!String(b.password || '')) throw httpErr(400, 'Isi password baru.');
    inv.akun = makeAkun({ user: inv.akun.user, password: b.password }, inv.slug, inv.akun);
    for (const [k, v] of userSessions) if (v.slug === inv.slug && k !== sesi.tok) userSessions.delete(k);
    userSessions.get(sesi.tok).hash = inv.akun.hash;
    save();
    return json(res, 200, { ok: true });
  }
  if (p === '/overview' && method === 'GET') {
    const tpl = inv.template && readTemplateMeta(inv.template);
    return json(res, 200, { ok: true, settings: {}, defaults: {}, templates: tpl ? [tpl] : [], invitations: [invAdmin(inv)], limits: { roomMax: ROOM_LIMIT, uploadMB: 0 } });
  }
  let m;
  if ((m = p.match(/^\/templates\/([a-z0-9-]+)\/data$/)) && method === 'GET') {
    if (m[1] !== inv.template || !readTemplateMeta(m[1])) throw httpErr(404, 'Template tidak ditemukan.');
    return json(res, 200, { ok: true, data: readConfigFile(templateDir(m[1])) });
  }
  if ((m = p.match(/^\/invitations\/([a-z0-9-]+)(\/|$)/))) {
    if (m[1] !== inv.slug) throw httpErr(403, 'Akun ini hanya untuk undangan "' + inv.title + '".');
    if (await apiInvite(req, res, u, p, true)) return;
  }
  throw httpErr(404, 'Endpoint tidak ditemukan.');
}

async function apiAdmin(req, res, u) {
  const p = u.pathname.slice('/api/admin'.length) || '/';
  const method = req.method;
  const ip = clientIp(req);

  const cookieFor = tok => 'sid=' + tok + '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' + (SESSION_MS / 1000) + (req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');

  // Status awal: apakah admin masih harus membuat password baru (pertama kali dibuka).
  if (p === '/status' && method === 'GET') return json(res, 200, { ok: true, setup: !!DB.admin.initial });

  // Pertama kali: pemilik membuat password baru, lalu langsung masuk. Hanya berlaku selama password belum pernah dibuat.
  if (p === '/setup' && method === 'POST') {
    if (!DB.admin.initial) throw httpErr(403, 'Password sudah dibuat. Silakan masuk.');
    if (req.headers['x-admin'] !== '1') throw httpErr(403, 'Permintaan ditolak.');
    const b = await readJson(req);
    const np = String(b.password || '');
    if (np.length < 8) throw httpErr(400, 'Password minimal 8 karakter.');
    if (np !== String(b.confirm || '')) throw httpErr(400, 'Konfirmasi password tidak sama.');
    DB.admin.salt = rid(16); DB.admin.hash = hashPw(np, DB.admin.salt); DB.admin.initial = false;
    sessions.clear();
    const tok = rid(24); sessions.set(tok, now() + SESSION_MS);
    save();
    return json(res, 200, { ok: true }, { 'Set-Cookie': cookieFor(tok) });
  }

  if (p === '/login' && method === 'POST') {
    if (DB.admin.initial) throw httpErr(403, 'Password belum dibuat. Muat ulang halaman untuk membuatnya.');
    const f = loginFails.get(ip);
    if (f && f.n >= 5 && f.until > now()) throw httpErr(429, 'Terlalu banyak percobaan. Coba lagi sebentar lagi.');
    const b = await readJson(req);
    const ok = String(b.user || '') === DB.admin.user && sameHex(hashPw(b.password || '', DB.admin.salt), DB.admin.hash);
    if (!ok) {
      const x = loginFails.get(ip) || { n: 0, until: 0 };
      x.n++; x.until = now() + 60000; loginFails.set(ip, x);
      await new Promise(r => setTimeout(r, 400));
      throw httpErr(401, 'Pengguna atau password salah.');
    }
    loginFails.delete(ip);
    const tok = rid(24); sessions.set(tok, now() + SESSION_MS);
    return json(res, 200, { ok: true, initial: false }, { 'Set-Cookie': cookieFor(tok) });
  }

  const tok = authOf(req);
  if (!tok) throw httpErr(401, 'Belum masuk.');
  if (method !== 'GET' && req.headers['x-admin'] !== '1') throw httpErr(403, 'Permintaan ditolak.');

  if (p === '/logout' && method === 'POST') { sessions.delete(tok); return json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' }); }
  if (p === '/me' && method === 'GET') return json(res, 200, { ok: true, user: DB.admin.user, initial: !!DB.admin.initial });

  if (p === '/password' && method === 'POST') {
    const b = await readJson(req);
    if (!sameHex(hashPw(b.old || '', DB.admin.salt), DB.admin.hash)) throw httpErr(400, 'Password lama salah.');
    const np = String(b.password || '');
    if (np.length < 8) throw httpErr(400, 'Password baru minimal 8 karakter.');
    DB.admin.salt = rid(16); DB.admin.hash = hashPw(np, DB.admin.salt); DB.admin.initial = false;
    for (const k of [...sessions.keys()]) if (k !== tok) sessions.delete(k);
    save();
    return json(res, 200, { ok: true });
  }

  if (p === '/overview' && method === 'GET') {
    adoptFolders();
    for (const t of listTemplates()) getInv('demo-' + t.id);
    return json(res, 200, {
      ok: true, settings: DB.settings, defaults: DB.defaults, templates: listTemplates(),
      invitations: Object.values(DB.invitations).filter(i => getInv(i.slug)).sort((a, b) => (a.demo - b.demo) || (b.created - a.created)).map(invAdmin),
      limits: { roomMax: ROOM_LIMIT, uploadMB: Math.round(MAX_UPLOAD / 1048576) }
    });
  }

  if (p === '/settings' && method === 'PUT') {
    const b = await readJson(req);
    if (b.whatsapp != null) {
      const w = cleanPhone(b.whatsapp);
      if (!w) throw httpErr(400, 'Nomor WhatsApp tidak valid. Contoh: 082132503180');
      DB.settings.whatsapp = w;
    }
    if (b.ice !== undefined) DB.settings.ice = normIce(b.ice);
    if (b.alamat !== undefined) DB.settings.alamat = normAlamat(b.alamat);
    if (b.defaults) { validateRoomInput(b.defaults, DB.defaults.min, DB.defaults.max); DB.defaults = normRoomCfg(b.defaults, DB.defaults); }
    save();
    return json(res, 200, { ok: true, settings: DB.settings, defaults: DB.defaults });
  }

  /* ---------- template ---------- */
  let m;
  if (p === '/templates/upload' && method === 'POST') {
    const id = cleanSlug(u.searchParams.get('id'));
    if (!validSlug(id)) throw httpErr(400, 'ID template tidak valid (huruf kecil, angka, tanda minus).');
    if (fs.existsSync(templateDir(id))) throw httpErr(409, 'Template dengan ID itu sudah ada.');
    const buf = await readBody(req, MAX_UPLOAD);
    const n = installZip(buf, TEMPLATES_DIR, id);
    const f = path.join(templateDir(id), 'template.json');
    if (!isFile(f)) fs.writeFileSync(f, JSON.stringify({ name: cleanText(u.searchParams.get('name') || id, 80), description: cleanText(u.searchParams.get('description') || '', 300) }, null, 2));
    return json(res, 200, { ok: true, files: n, template: readTemplateMeta(id) });
  }
  if ((m = p.match(/^\/templates\/([a-z0-9-]+)$/)) && method === 'DELETE') {
    const id = m[1];
    if (!readTemplateMeta(id)) throw httpErr(404, 'Template tidak ditemukan.');
    // undangan yang sudah dibuat adalah salinan mandiri, jadi aman menghapus template-nya
    const demoSlug = 'demo-' + id;
    if (DB.invitations[demoSlug]) removeInvitation(DB.invitations[demoSlug]);
    rmrf(templateDir(id));
    return json(res, 200, { ok: true });
  }
  if ((m = p.match(/^\/templates\/([a-z0-9-]+)\/data$/)) && method === 'GET') {
    if (!readTemplateMeta(m[1])) throw httpErr(404, 'Template tidak ditemukan.');
    return json(res, 200, { ok: true, data: readConfigFile(templateDir(m[1])) });
  }

  /* ---------- undangan ---------- */
  if (p === '/invitations' && method === 'POST') {          // dari template
    const b = await readJson(req);
    const slug = cleanSlug(b.slug);
    if (!validSlug(slug) || slug.startsWith('demo-')) throw httpErr(400, 'Alamat (slug) tidak valid. Pakai huruf kecil, angka, dan tanda minus, tanpa awalan "demo-".');
    if (DB.invitations[slug] || fs.existsSync(inviteDir(slug))) throw httpErr(409, 'Alamat itu sudah dipakai.');
    const tpl = readTemplateMeta(String(b.template || ''));
    if (!tpl) throw httpErr(400, 'Template tidak ditemukan.');
    const jadwal = normJadwal(b.jadwal);
    const akun = makeAkun(b.akun, slug);
    const tmp = path.join(INVITES_DIR, '.tmp-' + rid(6));
    try {
      fs.mkdirSync(INVITES_DIR, { recursive: true });
      copyTemplate(tpl.id, tmp);
      if (tpl.hasConfig && b.data && typeof b.data === 'object') fs.writeFileSync(path.join(tmp, 'config.js'), configJs(b.data, cleanText(b.title || slug, 80)));
      fs.renameSync(tmp, inviteDir(slug));
    } finally { rmrf(tmp); }
    const inv = newInvitation(slug, b.title, tpl.id, { jadwal, akun, showOnLanding: !!b.showOnLanding, roomCfg: normRoomCfg({ voice: b.voice == null ? undefined : b.voice === true, micAuto: b.micAuto == null ? undefined : b.micAuto === true }, Object.assign({}, DB.defaults, tpl.room || {})) });   // obrolan suara: ikut bawaan (bawaan awal: mati)
    return json(res, 200, { ok: true, invitation: invAdmin(inv) });
  }
  if (p === '/invitations/upload' && method === 'POST') {     // dari ZIP
    const slug = cleanSlug(u.searchParams.get('slug'));
    if (!validSlug(slug) || slug.startsWith('demo-')) throw httpErr(400, 'Alamat (slug) tidak valid. Pakai huruf kecil, angka, dan tanda minus, tanpa awalan "demo-".');
    if (DB.invitations[slug] || fs.existsSync(inviteDir(slug))) throw httpErr(409, 'Alamat itu sudah dipakai.');
    const buf = await readBody(req, MAX_UPLOAD);
    const n = installZip(buf, INVITES_DIR, slug);
    const inv = newInvitation(slug, u.searchParams.get('title') || slug, null);
    return json(res, 200, { ok: true, files: n, invitation: invAdmin(inv) });
  }
  if (p === '/cadangan' && method === 'GET') return await kirimCadangan(res);
  if (await apiInvite(req, res, u, p, false)) return;

  throw httpErr(404, 'Endpoint tidak ditemukan.');
}

/* ====================================================================
 *  SERVER HTTP
 * ==================================================================== */
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/admin/') || u.pathname === '/api/admin') return await apiAdmin(req, res, u);
    if (u.pathname.startsWith('/api/user/')) return await apiUser(req, res, u);
    const kiriman = u.pathname.match(/^\/api\/(rsvp|ucapan)\/([^/]+)$/);
    if (kiriman) return await terimaKiriman(req, res, kiriman[1], kiriman[2]);
    if (u.pathname.startsWith('/api/hadir/')) return await catatHadir(req, res, u.pathname.slice('/api/hadir/'.length));
    if (u.pathname.startsWith('/api/')) return apiPublic(req, res, u);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    return serveStatic(req, res, u);
  } catch (e) {
    const code = e.status || 500;
    if (code >= 500) console.error(e);
    if (res.headersSent) return res.destroy();
    json(res, code, { ok: false, error: code >= 500 ? 'Terjadi kesalahan di server.' : e.message });
  }
});
server.on('upgrade', (req, socket) => {
  let pathname = '';
  try { pathname = new URL(req.url, 'http://x').pathname; } catch (e) { }
  if (pathname !== '/ws') { socket.destroy(); return; }
  acceptWebSocket(req, socket);
});
server.on('clientError', (e, socket) => { try { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch (x) { } });
server.requestTimeout = 120000;

fs.mkdirSync(INVITES_DIR, { recursive: true });
adoptFolders();
server.listen(PORT, HOST, () => {
  console.log('Server undangan berjalan di http://localhost:' + PORT);
  console.log('  Landing : http://localhost:' + PORT + '/');
  console.log('  Admin   : http://localhost:' + PORT + '/admin');
  console.log('  Pemilik : http://localhost:' + PORT + '/edit');
  console.log('  Demo    : http://localhost:' + PORT + '/templates/pernikahan-kartun-3d/');
  console.log('  Folder undangan: ' + INVITES_DIR);
});
