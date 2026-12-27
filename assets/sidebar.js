/* Sidebar bersama: landing page, /admin, dan /edit.
   window.sideToggle() membuat tombol ☰ untuk ditaruh di header halaman.
   <script data-pin> : di layar lebar sidebar selalu tampil (dipakai admin dan pemilik). */
(function () {
  'use strict';
  const me = document.currentScript;
  const BASE = new URL('..', me.src);            // akar situs, juga benar bila dipasang di subfolder
  const PIN = me.hasAttribute('data-pin');
  const url = p => new URL(p, BASE).href;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const css = el('style');
  css.textContent =
    '#sb{position:fixed;top:0;bottom:0;left:0;z-index:61;width:232px;max-width:84vw;overflow:auto;overscroll-behavior:contain;background:#2a1f33;color:#f6ebd0;padding:14px 10px 24px;font:500 13.5px/1.4 Poppins,system-ui,sans-serif;transform:translateX(-105%);visibility:hidden;transition:transform .2s,visibility .2s}' +
    '#sb.on{transform:none;visibility:visible;box-shadow:8px 0 30px rgba(0,0,0,.35)}' +
    '#sb .sb-t{display:flex;align-items:center;gap:9px;font-weight:700;font-size:16px;color:#e2bf62;padding:2px 8px 6px}#sb .sb-t img{width:30px;height:30px;border-radius:8px}' +
    '#sb .sb-x{margin-left:auto;border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:8px;width:30px;height:30px;font-size:18px;cursor:pointer}' +
    '#sb h4{margin:14px 8px 4px;font-size:11px;font-weight:600;letter-spacing:.8px;text-transform:uppercase;color:#aa9bb6}' +
    '#sb a{display:block;padding:8px 10px;border-radius:9px;color:#f3ead8;text-decoration:none}#sb a:hover{background:rgba(255,255,255,.1)}' +
    '#sb a.cur{background:linear-gradient(90deg,#b88a2c,#e2bf62);color:#2d2008;font-weight:700}' +
    '#sbShade{position:fixed;inset:0;z-index:60;background:rgba(20,12,28,.5);display:none}#sbShade.on{display:block}' +
    '.sb-btn{flex:none;width:38px;height:38px;border-radius:10px;border:1px solid rgba(201,162,75,.45);background:rgba(127,110,140,.22);color:inherit;font-size:19px;line-height:1;padding:0;cursor:pointer}' +
    '.sb-btn.sb-float{position:fixed;top:12px;left:12px;z-index:5}' +
    (PIN ? '@media (min-width:1000px){#sb{transform:none;visibility:visible;box-shadow:none}#sb .sb-x,.sb-btn,#sbShade.on{display:none}body{padding-left:232px}.fullv{left:232px}#toast{margin-left:116px}}' : '');
  document.head.appendChild(css);

  const nav = el('nav'); nav.id = 'sb'; nav.setAttribute('aria-label', 'Menu situs');
  const shade = el('div'); shade.id = 'sbShade';
  const top = el('div', 'sb-t'), logo = el('img'), x = el('button', 'sb-x', '×');
  logo.src = url('assets/logo-karakter.svg'); logo.alt = ''; x.type = 'button'; x.setAttribute('aria-label', 'Tutup menu');
  top.append(logo, 'Undangan Digital', x); nav.appendChild(top);

  let opener = null;
  function open(btn) { opener = btn; nav.classList.add('on'); shade.classList.add('on'); setTimeout(() => x.focus(), 60); }
  function close() { if (!nav.classList.contains('on')) return; nav.classList.remove('on'); shade.classList.remove('on'); if (opener) opener.focus(); }
  x.addEventListener('click', close); shade.addEventListener('click', close);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  const here = location.pathname.replace(/(index\.html)?\/*$/, '');
  function link(box, text, href, outside) {
    const a = el('a', null, text); a.href = href;
    const u = new URL(href);
    if (!u.hash && u.origin === location.origin && u.pathname.replace(/\/+$/, '') === here) { a.className = 'cur'; a.setAttribute('aria-current', 'page'); }
    if (outside) { a.target = '_blank'; a.rel = 'noopener'; }
    a.addEventListener('click', close);
    box.appendChild(a); return a;
  }
  function group(title) { const g = el('div'); if (title) g.appendChild(el('h4', null, title)); nav.appendChild(g); return g; }

  const halaman = group('Halaman');
  link(halaman, 'Landing page', url('./'));
  const akun = el('div'); halaman.appendChild(akun);   // baru diisi bila server.js aktif
  const lp = group('Di landing page');
  [['Contoh undangan', 'contoh'], ['Fitur', 'fitur'], ['Ruang tamu', 'ruang'], ['Cara pesan', 'cara'], ['Tanya jawab', 'faq']].forEach(a => link(lp, a[0], url('./#' + a[1])));
  const demo = group('Demo template');
  const kontak = group('Bantuan');
  const wa = link(kontak, 'WhatsApp penjual', 'https://wa.me/6282132503180', true);

  const demos = list => { demo.querySelectorAll('a').forEach(a => a.remove()); list.forEach(t => link(demo, t.name, url(String(t.demo).replace(/^\//, '')))); };
  demos([{ name: 'Kartun 3D · Walimah', demo: 'templates/pernikahan-kartun-3d/' }, { name: 'Hotel Bintang 5', demo: 'templates/pernikahan-hotel-bintang-5/' }]);
  fetch(url('api/katalog'), { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j || !j.ok) return;   // hosting statis: tidak ada halaman login
    link(akun, 'Login pemilik undangan', url('edit'));
    link(akun, 'Halaman admin', url('admin'));
    demos(j.templates || []);
    if (j.whatsapp) wa.href = 'https://wa.me/' + String(j.whatsapp).replace(/\D/g, '');
  }).catch(() => { });

  document.body.append(shade, nav);
  window.sideToggle = function (cls) {
    const b = el('button', 'sb-btn' + (cls ? ' ' + cls : ''), '☰');
    b.type = 'button'; b.setAttribute('aria-label', 'Buka menu');
    b.addEventListener('click', () => open(b));
    return b;
  };
})();
