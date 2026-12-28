/* Semua tombol (landing, admin, pemilik) tampil sebagai ikon SVG saja. Sidebar tidak disentuh.
   Tombol tetap ditulis dengan teksnya: ikon dipilih dari teks itu, lalu teksnya disembunyikan dan dipakai
   sebagai keterangan (tooltip, popup saat ditekan lama, dan pembaca layar). Berlaku juga untuk tombol yang dibuat belakangan. */
(function () {
  'use strict';
  const P = {
    plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
    back: 'M19 12H5M11 6l-6 6 6 6', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', right: 'M9 6l6 6-6 6',
    upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3', download: 'M12 4v12M7 11l5 5 5-5M4 17v3h16v-3',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', open: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
    sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
    save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', key: 'M14 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM13 12l7 7M17 16l2-2',
    login: 'M14 4h5v16h-5M4 12h11M11 8l4 4-4 4', logout: 'M10 4H5v16h5M9 12h11M16 8l4 4-4 4',
    undo: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6', refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
    send: 'M21 3 10 14M21 3l-7 18-4-7-7-4z', play: 'M8 5l11 7-11 7z',
    chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 14a7 7 0 0 1 4 7',
    userx: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 8l5 5M22 8l-5 5',
    file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
    mail: 'M3 6h18v12H3zM3 7l9 7 9-7', layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
    gear: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    stop: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM6 6l12 12',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7M8 11h5',
    dot: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
  };
  // urutan penting: aturan yang lebih khusus di atas
  const ATURAN = [
    [/^×$/, 'x'], [/^RSVP/, 'check'], [/^Buku tamu/, 'book'], [/^Tutup semua/, 'up'], [/^Buka semua/, 'down'], [/^Tutup room/, 'stop'],
    [/^(Undangan)$/, 'mail'], [/^Template$/, 'layers'], [/^Pengaturan$/, 'gear'],
    [/^Room/, 'chat'], [/^Kirim &/, 'send'], [/^Tamu hadir/, 'users'], [/^Data undangan/, 'file'], [/^Masa aktif &/, 'calendar'],
    [/^Simpan/, 'save'], [/^Ganti password/, 'key'], [/^Masuk/, 'login'], [/^Keluarkan/, 'userx'], [/^Keluar/, 'logout'],
    [/^Kembalikan|^Atur ulang/, 'undo'], [/^Kembali/, 'back'], [/^Muat ulang/, 'refresh'], [/Unduh/, 'download'], [/Unggah|Mengunggah/, 'upload'],
    [/^Gandakan/, 'copy'], [/^Buat|^Tambah/, 'plus'], [/^Kirim|^Pesan|WhatsApp/, 'send'], [/^Salin/, 'copy'], [/^(Hapus|Kosongkan)/, 'trash'],
    [/^Kelola/, 'sliders'], [/^Buka/, 'open'], [/^(Tutup|Batal)/, 'x'], [/^Selesai/, 'check'], [/demo|^Coba/i, 'play']
  ];
  const svg = nama => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', P[nama]); s.appendChild(p);
    return s;
  };

  const css = document.createElement('style');
  css.textContent =
    'svg.ik{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    'button.ik-on,a.ik-on{display:inline-flex;align-items:center;justify-content:center;gap:0;min-width:40px}' +
    '.ik-t{position:absolute!important;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.btn.sm svg.ik{width:17px;height:17px}.ppl span button{min-width:20px!important}.ppl span button svg.ik{width:11px;height:11px;stroke-width:2.6}' +
    'a.fab.ik-on{padding:15px}.ik-busy svg{animation:ikKedip .8s ease-in-out infinite alternate}@keyframes ikKedip{to{opacity:.15}}' +
    '.ik-on,.sb-btn{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '.ik-tip{position:fixed;z-index:2147483647;left:0;top:0;max-width:min(260px,90vw);padding:7px 11px;border-radius:9px;background:#1b1426;color:#fff;font:600 12.5px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.28);pointer-events:none}' +
    '.hide.ik-on{display:none!important}.tgl .chev svg,.dgrp .ch svg{width:14px;height:14px;display:block}';
  document.head.appendChild(css);

  const LEWATI = '#sb,.sb-btn,.pgb,.sw,.dgrp,.tgl';
  /* sembunyikan teks (tetap ada untuk pembaca layar) dan jadikan tooltip */
  function ringkas(b) {
    let teks = '';
    [...b.childNodes].forEach(n => {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
      const s = document.createElement('span'); s.className = 'ik-t'; s.textContent = n.nodeValue.trim();
      b.replaceChild(s, n);
    });
    [...b.children].forEach(c => { if (c.tagName !== 'svg' && !c.querySelector('svg') && c.textContent.trim()) c.classList.add('ik-t'); });
    b.querySelectorAll('.ik-t').forEach(s => { teks += (teks ? ' ' : '') + s.textContent; });
    if (!teks) return;
    if (!b.title || b.dataset.ik === b.title) b.title = teks;
    if (!b.hasAttribute('aria-label') || b.dataset.ik === b.getAttribute('aria-label')) b.setAttribute('aria-label', teks);
    b.dataset.ik = teks;
  }
  function hias(b) {
    if (b.closest(LEWATI)) return;
    // tombol yang sudah punya ikon sendiri (mis. WhatsApp di landing): cukup teksnya disembunyikan
    if (b.querySelector('svg')) { b.classList.add('ik-on'); ringkas(b); return; }
    const teks = b.textContent.trim();
    if (!teks) return;
    // tanda teks lama (+ ← ↺ ▶) diganti ikon
    const awal = b.firstChild;
    if (awal && awal.nodeType === 3) awal.nodeValue = awal.nodeValue.replace(/^\s*[+←↺▶]\s*/, '');
    const bersih = b.textContent.trim();
    let nama = (ATURAN.find(a => a[0].test(bersih)) || [0, 'dot'])[1];
    // tombol lipat: panah mengikuti terbuka/tertutup
    if (b.hasAttribute('aria-expanded') && /^(Buka|Tutup)$/.test(bersih)) nama = bersih === 'Buka' ? 'down' : 'up';
    if (bersih === '×') { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || 'Tutup'); b.textContent = ''; }
    b.classList.add('ik-on');
    b.classList.toggle('ik-busy', /…$/.test(bersih));   // mis. "Mengunggah…": tanpa teks, ikonnya berkedip
    ringkas(b);
    b.prepend(svg(nama));
  }
  function panah(s) { if (!s.querySelector('svg')) { s.textContent = ''; s.appendChild(svg(s.classList.contains('ch') ? 'down' : 'right')); } }
  function sapu() {
    document.querySelectorAll('button,a.btn,a.fab').forEach(hias);
    document.querySelectorAll('.tgl .chev,.dgrp .ch').forEach(panah);
  }
  new MutationObserver(sapu).observe(document.body, { childList: true, subtree: true });
  sapu();

  /* tekan lama pada tombol simbol: muncul nama tombolnya, tanpa menjalankan tombol itu */
  const TOMBOL = '.ik-on,.sb-btn', tip = document.createElement('div');
  tip.className = 'ik-tip'; tip.setAttribute('role', 'tooltip');
  let tunggu = 0, sembunyi = 0, awalX = 0, awalY = 0, ditahan = null, telan = false;
  function tampil(b) {
    const nama = b.getAttribute('aria-label') || b.title;
    if (!nama || !b.isConnected) return;
    ditahan = b; telan = true;
    tip.textContent = nama; document.body.appendChild(tip);
    const r = b.getBoundingClientRect(), t = tip.getBoundingClientRect(), lebar = document.documentElement.clientWidth;
    tip.style.left = Math.max(6, Math.min(lebar - t.width - 6, r.left + r.width / 2 - t.width / 2)) + 'px';
    tip.style.top = (r.top - t.height - 10 >= 6 ? r.top - t.height - 10 : r.bottom + 10) + 'px';   // di atas jari; bila tidak muat, di bawah
  }
  const hilang = () => { clearTimeout(tunggu); clearTimeout(sembunyi); tip.remove(); };
  document.addEventListener('pointerdown', e => {
    hilang(); ditahan = null; telan = false;
    const b = e.button === 0 && e.target.closest && e.target.closest(TOMBOL);
    if (!b) return;
    awalX = e.clientX; awalY = e.clientY;
    tunggu = setTimeout(() => tampil(b), 450);
  }, true);
  document.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - awalX, e.clientY - awalY) > 10) clearTimeout(tunggu); }, true);
  const lepas = () => {
    clearTimeout(tunggu);
    if (!telan) return;
    sembunyi = setTimeout(() => tip.remove(), 1500);
    setTimeout(() => { telan = false; }, 350);   // klik menyusul segera setelah jari diangkat
  };
  document.addEventListener('pointerup', lepas, true);
  document.addEventListener('pointercancel', lepas, true);
  document.addEventListener('click', e => {
    if (telan && ditahan && ditahan.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); telan = false; }
  }, true);
  // menu bawaan HP saat menahan tautan/tombol akan menutupi nama tombol
  document.addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse' && e.target.closest && e.target.closest(TOMBOL)) e.preventDefault(); }, true);
  addEventListener('scroll', hilang, true);
})();
