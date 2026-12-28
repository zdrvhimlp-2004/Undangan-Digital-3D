/* Mencatat pengunjung undangan (disisipkan server.js ke halaman undangan), juga konfirmasi kehadiran dan buku tamu.
   Dikirim: nama tamu, ID acak peramban ini, ukuran layar, dan lama halaman tampil di layar. IP, waktu, dan jenis HP dibaca server. */
(function () {
  'use strict';
  // di alamat <slug>.domain jalurnya tidak memuat slug: dipakai data-slug yang disisipkan server
  var m = location.pathname.match(/\/undangan\/([a-z0-9-]+)\//i);
  var slug = (document.currentScript && document.currentScript.getAttribute('data-slug')) || (m && m[1]);
  if (!slug) return;
  var url = '/api/hadir/' + slug.toLowerCase();
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; };
  var id = ls('uw_vid');
  if (!/^[a-f0-9]{24}$/.test(id || '')) {
    var r = new Uint8Array(12); crypto.getRandomValues(r);
    id = Array.prototype.map.call(r, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    ls('uw_vid', id);
  }
  var to = '';
  try { to = (new URLSearchParams(location.search).get('to') || '').trim(); } catch (e) { }
  function nama() { var i = document.getElementById('guestName'); return (i && i.value.trim()) || to || ls('uw_name') || ''; }
  var dipakai = nama();   // nama yang sudah pasti; detak tidak membaca kolom yang sedang diketik
  var tampil = function () { return document.visibilityState !== 'hidden'; };
  var sejak = tampil() ? Date.now() : 0;
  function lama() {   // detik tampil di layar sejak laporan terakhir
    if (!sejak) return 0;
    var s = (Date.now() - sejak) / 1000; sejak = Date.now();
    return Math.min(60, Math.max(0, s));
  }
  function kirim(masuk) {
    fetch(url, {
      method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, nama: dipakai, masuk: !!masuk, detik: lama(), layar: screen.width + 'x' + screen.height })
    }).catch(function () { });
  }
  kirim(false);
  setInterval(function () { if (tampil()) kirim(false); }, 30000);
  document.addEventListener('visibilitychange', function () {
    if (tampil()) { sejak = Date.now(); return; }
    kirim(false); sejak = 0;
  });
  window.addEventListener('pagehide', function () { if (sejak) kirim(false); sejak = 0; });
  /* "masuk" = tamu benar-benar masuk dunia undangan atau membuka kartunya (bukan sekadar membuka tautan) */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#goBtn,#envLetter');
    if (b && (b.id === 'envLetter' || nama())) { dipakai = nama(); kirim(true); }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'guestName' && nama()) { dipakai = nama(); kirim(true); } }, true);

  /* RSVP dan ucapan disimpan juga di server, agar terlihat oleh pemilik. Dibaca pada fase tangkap, sebelum kolomnya dikosongkan game. */
  var ambil = function (i) { var x = document.getElementById(i); return x ? x.value.trim() : ''; };
  function setor(jenis, isi) {
    isi.id = id;
    fetch('/api/' + jenis + '/' + slug.toLowerCase(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi), keepalive: true }).catch(function () { });
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#rsvSend,#rsvCopy,#gbSave') : null;
    if (!t) return;
    if (t.id === 'gbSave') {
      var n = ambil('gbName'), m = ambil('gbMsg');
      if (n && m) setor('ucapan', { nama: n, pesan: m });
      return;
    }
    var pilih = document.querySelector('#rsvOpts button.sel');
    if (pilih) setor('rsvp', { nama: (window.W && window.W.guest) || nama(), jawab: pilih.getAttribute('data-v'), jumlah: ambil('rsvPax') });
  }, true);
})();
