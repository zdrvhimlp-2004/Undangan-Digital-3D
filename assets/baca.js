/* Teks dibacakan: percakapan warga dan kartu undangan dibaca dengan suara bawaan peramban.
   Huruf Arab dibaca dalam bahasa Arab; huruf Latin memakai bahasa yang dipilih (bawaan Indonesia) karena dari
   hurufnya saja bahasa Indonesia dan Inggris tidak bisa dibedakan. Boleh bercampur, dibaca per potongan.
   Diatur per undangan lewat config.js: baca: { aktif: true, bahasa: 'id-ID', kecepatan: 1 }. */
(() => {
  const synth = window.speechSynthesis, cfg = window.UNDANGAN && window.UNDANGAN.baca;
  if (!synth || !window.SpeechSynthesisUtterance || !(cfg && cfg.aktif)) return;
  const LATIN_BHS = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(cfg.bahasa || '') ? cfg.bahasa : 'id-ID';
  const LAJU = Math.min(2, Math.max(0.5, Number(cfg.kecepatan) || 1));
  // sebagian HP Android masih menyebut bahasa Indonesia "in" (kode lama), bukan "id"
  const kode = l => String(l).toLowerCase().replace(/_/g, '-').replace(/^in(?=-|$)/, 'id');
  function pilihSuara(daftar, lang) {
    const mau = kode(lang), pokok = mau.split('-')[0];
    return daftar.find(x => kode(x.lang) === mau) || daftar.find(x => kode(x.lang).split('-')[0] === pokok);
  }
  const ARAB = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/, LATIN = /[A-Za-z\u00C0-\u024F]/;

  /* pecah teks menurut aksara; angka dan tanda baca ikut potongan yang sedang berjalan */
  function potong(teks) {
    const hasil = []; let bahasa = null, isi = '';
    (String(teks).match(/\s+|[^\s]+/g) || []).forEach(kata => {
      const b = ARAB.test(kata) ? 'ar' : LATIN.test(kata) ? 'id' : null;
      if (b && bahasa && b !== bahasa) { hasil.push([bahasa, isi]); isi = ''; }
      if (b) bahasa = b;
      isi += kata;
    });
    if (isi.trim()) hasil.push([bahasa || 'id', isi]);
    // kalimat panjang dipecah: sebagian peramban berhenti sendiri di tengah ucapan yang terlalu panjang
    return hasil.flatMap(([b, t]) => (t.match(/[^.!?\n؟]+[.!?\n؟]*/g) || []).map(s => [b, s.trim()]).filter(x => /[^\s.!?,;:]/.test(x[1])));
  }
  const bisu = () => { const a = window.W && window.W.audioOn && window.W.audioOn(); return !!a && !a.nature && !a.sfx; };
  const diam = () => synth.cancel();
  function baca(teks) {
    diam();
    if (bisu()) return;
    const suara = synth.getVoices();
    potong(teks).forEach(([b, t]) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = b === 'ar' ? 'ar-SA' : LATIN_BHS;
      const v = pilihSuara(suara, u.lang); if (v) u.voice = v;
      u.rate = b === 'ar' ? LAJU * 0.85 : LAJU;   // Arab dibaca sedikit lebih pelan
      synth.speak(u);
    });
  }
  synth.getVoices();                       // sebagian peramban baru memuat daftar suara setelah diminta
  addEventListener('pagehide', diam);
  document.addEventListener('visibilitychange', () => { if (document.hidden) diam(); });

  const W = window.W;
  if (W && W.say) {
    const asli = W.say;
    W.say = function (name, text) {
      baca(W.tpl ? W.tpl(text) : text);
      return asli.apply(this, arguments).then(r => { diam(); return r; }, e => { diam(); throw e; });
    };
  }
  /* tombol suara dimatikan = berhenti membaca */
  const tombol = document.getElementById('bSnd');
  if (tombol) tombol.addEventListener('click', () => { if (bisu()) diam(); });
  /* kartu undangan dibacakan saat dibuka */
  const kartu = document.getElementById('mCard'), isi = document.getElementById('cardBox');
  if (!kartu || !isi) return;
  let terbuka = false;
  new MutationObserver(() => {
    const buka = kartu.classList.contains('show');
    if (buka === terbuka) return;
    terbuka = buka;
    if (!buka) return diam();
    setTimeout(() => {
      if (!terbuka) return;
      const jalan = document.createTreeWalker(isi, NodeFilter.SHOW_TEXT), baris = [];
      let blokLalu = null;
      for (let n; (n = jalan.nextNode());) {
        const el = n.parentElement, teks = n.nodeValue.trim();
        if (!teks || el.closest('button,a,input,select,textarea,script,style') || !el.getClientRects().length) continue;
        let blok = el; while (blok !== isi && getComputedStyle(blok).display.startsWith('inline')) blok = blok.parentElement;   // satu baris tampilan = satu ucapan
        if (blok === blokLalu) baris[baris.length - 1] += ' ' + teks; else baris.push(teks);
        blokLalu = blok;
      }
      baca(baris.join('\n'));
    }, 250);
  }).observe(kartu, { attributes: true, attributeFilter: ['class'] });
})();
