/* =====================================================================
   promo.js — popup iklan di dalam dunia
   ---------------------------------------------------------------------
   20 detik setelah tamu menekan "Jelajahi Dunia", muncul popup: logo, beberapa
   karakter lucu yang melambai, ajakan membuat undangan digital multiplayer, dan
   tombol menuju halaman utama (root domain tempat undangan ini dihosting).
   Muncul sekali per kunjungan; menunggu dulu bila tamu sedang dialog/sinematik.

   Bawaan: tampil HANYA di halaman demo (alamat /templates/...), tidak di undangan pelanggan
   (sama seperti palang iklan). Atur lewat config.js -> iklan:
     iklan: { popup: true,            // true = paksa tampil, false = sembunyikan
              detik: 20,              // jeda setelah mulai menjelajah
              judul: 'Mau buat undangan digital multiplayer kayak gini?',
              isi: '...',             // kalimat kecil di bawah judul
              tombol: 'Klik di sini',
              link: '/' }             // bawaan: root domain (https://domainmu/)
   ===================================================================== */
(function () {
  'use strict';
  const W = window.W, CFG = window.UNDANGAN || {};
  if (!W) return;
  const IK = Object.assign({}, CFG.iklan || {});
  const demo = /\/templates\//.test(location.pathname);
  const on = typeof IK.popup === 'boolean' ? IK.popup : demo;
  if (!on) return;

  const SECS = Math.max(1, +IK.detik || 20);
  const $ = id => document.getElementById(id);
  const clip = (v, n) => String(v).slice(0, n);
  const T = {
    brand: clip(IK.judul || 'Darul Istifadah Wal Ifadah', 60),
    head: clip(IK.judul2 || IK.headline || 'Mau buat undangan digital multiplayer kayak gini?', 120),
    body: clip(IK.isi || 'Dunia 3D yang bisa dijelajahi bareng tamu, lengkap dengan obrolan, buku tamu, dan RSVP.', 200),
    btn: clip(IK.tombol || 'Klik di sini', 30)
  };
  /* tujuan: root domain (mis. https://domainmu.com/). Hanya http(s) atau jalur relatif yang diterima. */
  function target() {
    const l = String(IK.link || '/').trim();
    if (/^https?:\/\//i.test(l)) return l;
    if (l.charAt(0) === '/') return location.origin + l;
    return location.origin + '/';
  }

  let shown = false;
  try { shown = sessionStorage.getItem('uw_promo') === '1'; } catch (e) { }

  function inject() {
    const css = document.createElement('style');
    css.textContent =
      '#mPromo .mcard{text-align:center;padding-top:26px}' +
      '#promoLogo{width:64px;height:64px;border-radius:16px;box-shadow:0 4px 14px rgba(0,0,0,.28),0 0 0 3px #fff;image-rendering:pixelated;display:block;margin:0 auto 4px}' +
      '#promoBrand{font:700 11px var(--ui);letter-spacing:1.4px;text-transform:uppercase;color:#8a6b22;margin:8px 0 2px}' +
      '#promoCast{display:flex;justify-content:center;align-items:flex-end;gap:2px;margin:16px 0 4px;height:124px}' +
      '#promoCast canvas{image-rendering:pixelated;animation:pHop 1.1s ease-in-out infinite}' +
      '#promoCast canvas:nth-child(2){animation-delay:.18s}#promoCast canvas:nth-child(3){animation-delay:.36s}#promoCast canvas:nth-child(4){animation-delay:.54s}' +
      '@keyframes pHop{0%,100%{transform:translateY(0)}45%{transform:translateY(-7px)}}' +
      '#mPromo h2{font-size:21px;line-height:1.28;margin:8px 6px 2px}' +
      '#mPromo .pbtn{margin-top:14px;font-size:15.5px;padding:13px 14px}' +
      '#mPromo .plater{background:none;color:#7a6a52;font-weight:600;box-shadow:none;margin-top:4px;padding:8px}' +
      '@media (prefers-reduced-motion:reduce){#promoCast canvas{animation:none}}';
    document.head.appendChild(css);

    const m = document.createElement('div'); m.className = 'modal'; m.id = 'mPromo';
    m.innerHTML =
      '<div class="mcard"><button class="mx" id="promoX" aria-label="Tutup">×</button>' +
      '<img id="promoLogo" alt="" src="logo.svg">' +
      '<div id="promoBrand"></div>' +
      '<div id="promoCast"></div>' +
      '<h2 id="promoHead"></h2><p id="promoBody"></p>' +
      '<a class="act gold pbtn" id="promoGo" target="_blank" rel="noopener"></a>' +
      '<button class="act plater" id="promoLater" type="button">Nanti saja</button></div>';
    document.body.appendChild(m);
    m.addEventListener('pointerdown', e => e.stopPropagation());
    m.addEventListener('click', e => { if (e.target === m) W.closeModals(); });
    $('promoX').addEventListener('click', () => W.closeModals());
    $('promoLater').addEventListener('click', () => W.closeModals());
    $('promoBrand').textContent = T.brand;
    $('promoHead').textContent = T.head;
    $('promoBody').textContent = T.body;
    const go = $('promoGo'); go.textContent = T.btn; go.href = target();
  }

  /* karakter lucu: potongan satu frame dari lembar sprite (manusia: baris 5 = melambai; hewan: frame 0), digambar tajam tanpa pemulusan */
  let castT = 0;
  function drawCast() {
    const box = $('promoCast'); if (!box || !W.sprites) return;
    box.textContent = '';
    const cast = [
      { kind: 'human', look: 'anak1', s: 4.2 }, { kind: 'human', look: 'groom', s: 4.4 },
      { kind: 'human', look: 'rani', s: 4.4 }, { kind: 'animal', animal: 'rabbit', s: 4.2 }
    ];
    const cells = [];
    cast.forEach(c => {
      try {
        const sh = c.kind === 'human' ? W.sprites.human(W.LOOKS[c.look]) : W.sprites.animal(c.animal, 0);
        const cv = document.createElement('canvas'); cv.width = sh.fw; cv.height = sh.fh;
        cv.style.width = sh.fw * c.s + 'px'; cv.style.height = sh.fh * c.s + 'px';
        box.appendChild(cv); cells.push({ cv, sh, human: c.kind === 'human' });
      } catch (e) { }
    });
    const paint = () => {
      const f = Math.floor(performance.now() / 420) % 2;
      cells.forEach(c => {
        const x = c.cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.cv.width, c.cv.height);
        const col = c.human ? f : (f ? 1 : 0), row = c.human ? 5 : 0;
        x.drawImage(c.sh.cv, col * c.sh.fw, row * c.sh.fh, c.sh.fw, c.sh.fh, 0, 0, c.sh.fw, c.sh.fh);
      });
    };
    paint(); clearInterval(castT); castT = setInterval(paint, 210);
  }

  function free() { return W.started && !W.busy && !W.scripting && !W.cine && !W.modalOpen && !W.seat; }
  function show() {
    if (shown) return;
    shown = true; try { sessionStorage.setItem('uw_promo', '1'); } catch (e) { }
    drawCast();
    W.openModal('mPromo');
  }
  /* tutup = hentikan animasi kecil di latar */
  const prevClose = W.onModalClose;
  W.onModalClose = id => { if (id === 'mPromo') clearInterval(castT); if (prevClose) prevClose(id); };

  function arm() {
    inject();
    let t0 = performance.now();
    const timer = setInterval(() => {
      if (shown) { clearInterval(timer); return; }
      if (performance.now() - t0 < SECS * 1000) return;
      if (free()) { clearInterval(timer); show(); }   /* sedang dialog/sinematik: tunggu sampai bebas */
    }, 500);
  }
  if (shown) return;
  const poll = setInterval(() => { if (W.started) { clearInterval(poll); arm(); } }, 400);
})();
