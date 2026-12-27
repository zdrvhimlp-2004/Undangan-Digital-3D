/* Mencatat pengunjung undangan (disisipkan server.js ke halaman undangan).
   Dikirim: nama tamu, ID acak peramban ini, dan ukuran layar. IP, waktu, dan jenis HP dibaca server. */
(function () {
  'use strict';
  var m = location.pathname.match(/\/undangan\/([a-z0-9-]+)\//i);
  if (!m) return;
  var url = '/api/hadir/' + m[1].toLowerCase();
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
  function kirim(masuk) {
    fetch(url, {
      method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id, nama: nama(), masuk: !!masuk, layar: screen.width + 'x' + screen.height })
    }).catch(function () { });
  }
  kirim(false);
  /* "masuk" = tamu benar-benar masuk dunia undangan atau membuka kartunya (bukan sekadar membuka tautan) */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#goBtn,#envLetter');
    if (b && (b.id === 'envLetter' || nama())) kirim(true);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'guestName' && nama()) kirim(true); }, true);
})();
